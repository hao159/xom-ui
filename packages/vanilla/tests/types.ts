import {DataSource,createGrid,createDatePicker,createMultiSelect,createAutoComplete,setTheme,type GridOptions,type Query,type ReadResult} from '../dist/index.js';
interface Order{id:number;name:string;amount:number;created:Date;status:string;}
const source=new DataSource<Order>({data:[{id:1,name:'Hi',amount:12,created:new Date(),status:'Mới'}],aggregate:[{field:'amount',aggregate:'sum'}]});
const remote=new DataSource<Order>({read:async(query:Query<Order>,signal:AbortSignal):Promise<ReadResult<Order>>=>{signal.throwIfAborted();return {data:[],total:0}}});
const opts:GridOptions<Order>={dataSource:source,columns:[{field:'name',type:'string'},{field:'created',type:'datetime'}],virtual:{pageSize:100,maxPages:4},filterMode:'both',selectable:'multiple',editable:{validate:row=>row.amount<0?{amount:'invalid'}:null}};const grid=createGrid('#grid',opts);grid.setColumnFilter('amount',{field:'amount',operator:'gte',value:10});grid.resizeColumn('name',160);grid.scrollToIndex(0);source.update(1,{name:'OK'});await remote.read();createDatePicker('#date',{onChange:date=>date?.toISOString()});createMultiSelect('#multi',{items:[{value:1,label:'One'}],onChange:values=>values.map(String)});createAutoComplete('#auto',{read:async(term,signal)=>[{label:term,value:term}]});setTheme('#grid',{preset:'shadcn',mode:'dark',tokens:{'--xv-accent':'#abc'}});
// @ts-expect-error invalid sort direction
source.sort([{field:'id',dir:'up'}]);
// @ts-expect-error invalid widget value
createMultiSelect('#multi',{value:'One'});

const excelGrid=createGrid<Order>('#excel',{dataSource:source,columns:[{field:'id',pinned:'left'},{field:'name',wrap:true},{field:'amount',pinned:'right'}],resizable:{rows:true,columns:true,minRowHeight:28,maxRowHeight:260,maxRowSizes:500},editable:{mode:'incell',save:async(row,previous,signal,context)=>{signal.throwIfAborted();context.requestId.toUpperCase();row.id;previous?.id;}}});
excelGrid.pinColumn('name','left');excelGrid.pinColumn('name',false);excelGrid.resizeRow(1,90);excelGrid.autoFitRow(1);excelGrid.autoFitRows();excelGrid.resetRowHeight(1);excelGrid.getPinnedColumns().map(x=>x.effective);excelGrid.editRow(1);excelGrid.editCell(1,'name');excelGrid.cancelEdit();excelGrid.getEditingState().mode;
// @ts-expect-error invalid pin side
excelGrid.pinColumn('name','middle');
// @ts-expect-error invalid editor mode
createGrid('#invalid',{dataSource:source,columns:['id'],editable:{mode:'spreadsheet'}});

// Native widgets and reports have framework-independent TypeScript types.
import {createNumericTextBox,createDropDownList,createDateTimePicker,getTheme,resetTheme} from '../dist/index.js';
import {attachGridReports} from '../dist/reports.js';
const nativeNumeric=createNumericTextBox('#number',{value:1,step:.25,decimals:2,culture:'vi-VN'});
nativeNumeric.setReadonly(true);
createDropDownList('#choices',{virtual:{itemHeight:40},items:[{value:1,label:'One'}]});
createDatePicker('#date-test',{firstDayOfWeek:0,disableDates:d=>d.getDay()===0});
createDateTimePicker('#time-test',{timeInterval:15});
setTheme('#host',{mode:'system'});getTheme('#host');resetTheme('#host');

const lifecycleSource = DataSource.create([{id:1,name:'An',amount:20}]);
const stopLifecycle = lifecycleSource.on('requestStart', e => { if(e.kind==='window')e.preventDefault(); });
lifecycleSource.on('change', e => {const total:number=e.snapshot.total; void total;});
void lifecycleSource.insert(0,{id:2,name:'Bình',amount:10});
void lifecycleSource.fetch(s=>{const total:number=s.total; void total;});
void lifecycleSource.pushUpdate({id:1,name:'An mới',amount:30});
const lifecycleRows = lifecycleSource.data();
const lifecycleSkip:number=lifecycleSource.skip();
stopLifecycle();
void lifecycleRows; void lifecycleSkip;

import {RecordSchema,type DataSchema,type DataModel,type HttpReadOptions} from '../dist/index.js';
type TypedInvoice={id:number;amount:number;paid:boolean;date:Date};
const typedModel:DataModel<TypedInvoice>={id:'id',fields:{id:{type:'number',required:true},amount:{type:'number',validate:(value,row)=>typeof value==='number'&&row.amount>=0},paid:{type:'boolean',defaultValue:false},date:{type:'date'}}};
const typedSchema:DataSchema<TypedInvoice>={model:typedModel,data:'payload.rows',total:r=>(r as {count:number}).count};
const typedHttp:HttpReadOptions<TypedInvoice>={url:'/orders',method:'GET',parameterMap:q=>({skip:q.offset,take:q.take,sort:q.sort})};
const typedDs=new DataSource<TypedInvoice>({schema:typedSchema,transport:{read:typedHttp}});
const typedModelRecord:TypedInvoice=new RecordSchema<TypedInvoice>({model:typedModel}).create({id:1,amount:1,date:new Date()});
const typedDate:Date|undefined=typedDs.get(1)?.date;void typedDate;void typedModelRecord;

import {mapChoices,type ChoiceQuery,type ChoicePageOptions,type ChoicePageState} from '../dist/index.js';
const choiceRows=mapChoices([{record:{id:1,label:'An'}}],'record.label','record.id');
const choicePager:ChoicePageOptions={pageSize:20,read:async(q:ChoiceQuery,signal)=>{signal.throwIfAborted();return {items:[],total:0}},resolveValues:async(ids,signal)=>{signal.throwIfAborted();return ids.map(id=>({value:id,label:String(id)}))}};
const pagedChoice=createDropDownList('#remote-choice',{paged:choicePager,filter:'startswith',ignoreCase:false,onFiltering:q=>q.term!=='x'});
const state:ChoicePageState=pagedChoice.getPageState();void state;
void pagedChoice.goToPage(2);void pagedChoice.refresh();void pagedChoice.resolveSelection();
pagedChoice.setDataSource({dataSource:[{id:1,title:'An'}],dataTextField:'title',dataValueField:'id'});
pagedChoice.setDataSource(choiceRows);

import type {ChoiceRangeOptions,ChoiceRangeState} from '../dist/index.js';
const choiceRangeOptions:ChoiceRangeOptions={itemHeight:40,maxHeight:240,overscan:4,maxPages:4,maxInFlight:2,requestTimeout:2000,maxRows:100000};
const rangeChoice=createDropDownList('#range-choice',{paged:{pageSize:20,scroll:choiceRangeOptions,read:async(q,s)=>{s.throwIfAborted();return {items:[],total:0,revision:q.revision??'r1'}}}});
const rangeState:ChoiceRangeState=rangeChoice.getRangeState();void rangeState;rangeChoice.scrollToIndex(0);

import type {ChoiceLocateResult,ChoiceBulkEvent,ChoiceMessages} from '../dist/index.js';
const choiceMessages:ChoiceMessages={clear:'Clear',noData:'Nothing'};
const located=createDropDownList('#located',{size:'large',rounded:'medium',fillMode:'outline',messages:choiceMessages,clearButton:true,headerTemplate:'Products',noDataTemplate:()=>document.createTextNode('Empty'),paged:{scroll:true,locateValue:async(value,q,s):Promise<ChoiceLocateResult>=>({index:0,revision:q.revision??'r1'}),read:async(q,s)=>({items:[],total:0,revision:q.revision??'r1'})}});
void located.locateSelected();located.clear();
const bulkChoice=createMultiSelect('#bulk',{checkboxes:true,autoClose:true,selectAll:true,tagTemplate:item=>item.label,onDeselect:i=>i.value!==1,onSelectAllChange:(e:ChoiceBulkEvent)=>{void e.ids}});
bulkChoice.deselect(1);bulkChoice.selectAllLoaded(false);

import type {ChoiceCascadeFilter,ChoiceCascadeEvent} from '../dist/index.js';
const parentChoice=createDropDownList('#parent-choice',{dataSource:[{id:0,name:'Zero',region:{key:'region'}}],dataValueField:'id',dataTextField:'name',retainRecords:true});
const childChoice=createDropDownList('#child-choice',{cascadeFrom:parentChoice,cascadeFromField:'region',cascadeFromParentField:'region.key',dataSource:[{id:1,name:'Child',region:'region'}],dataValueField:'id',dataTextField:'name',onCascade:(e:ChoiceCascadeEvent)=>{void e.parentValue}});
const cascadeFilter:ChoiceCascadeFilter|null=childChoice.getCascadeFilter();void cascadeFilter;
const stopChoice=parentChoice.subscribeValue(value=>{const id:number|string|null=value;void id;});stopChoice();

// Alpha.16: a native typed source can be shared by the Grid and choice widgets.
const sharedChoiceSource = new DataSource({data:[{id:1,name:'Tea'}]});
const sharedChoice = createDropDownList('#choice-source',{dataSource:sharedChoiceSource,dataTextField:'name',dataValueField:'id',value:1});
sharedChoice.setDataSource(sharedChoiceSource);
sharedChoice.getDataSource();
void sharedChoiceSource.readQuery({...sharedChoiceSource.query,offset:0,take:20});

import type {GridState,GridStateResult,GridStateGroupPath,GridSortEvent,GridPageEvent} from '../dist/index.js';
const savedGridState:GridState<Order>=grid.getState();
const restored:GridStateResult<Order>=await grid.restoreState(savedGridState,{allowSharedQuery:true});
const detailIds:(string|number)[]=restored.skippedDetails;
const groupPaths:GridStateGroupPath<Order>[]=restored.skippedGroups;
void detailIds;void groupPaths;
const eventGrid=createGrid('#state',{dataSource:source,columns:['id','name'],onSort:(e:GridSortEvent<Order>)=>e.preventDefault(),onPage:(e:GridPageEvent)=>{if(e.page>2)return false}});
void restored;eventGrid.getOptions();
const initialStateGrid=createGrid('#initial-state',{dataSource:source,columns:['id','name'],autoBind:false});
const initialRestored:GridStateResult<Order>=await initialStateGrid.setOptions(savedGridState,{allowSharedQuery:true});
const verifiedStateQuery=await source.setQuery({offset:0,take:50},{requireVerified:true});
void initialRestored; void verifiedStateQuery;
// @ts-expect-error requireVerified is an explicit boolean option
void source.setQuery({offset:0},{requireVerified:'yes'});

import type {GridEditorIntent,GridCellCloseEvent,GridRemoveEvent,GridSaveChangesEvent} from '../dist/index.js';
const eventsGrid=createGrid('#edit-events',{dataSource:source,columns:['id','name'],editable:{mode:'incell'},onBeforeEdit:(e:GridEditorIntent<Order>)=>{if(e.row.id===1)e.preventDefault()},onCellClose:(e:GridCellCloseEvent<Order>)=>{void e.phase},onRemove:(e:GridRemoveEvent<Order>)=>{void e.id},onSaveChanges:(e:GridSaveChangesEvent)=>{if(e.retry)return false}});
const rowSaved:boolean=await eventsGrid.saveRow();void rowSaved;

import type {GridChangingEvent,GridNavigateEvent,GridBindingEvent,GridKeyEvent} from '../dist/index.js';
const eventView=createGrid('#nav',{dataSource:source,columns:['id','name'],autoBind:false,selectable:'multiple',onChanging:(e:GridChangingEvent<Order>)=>{if(e.kind==='row'&&e.selection.includes(1))e.preventDefault()},onNavigate:(e:GridNavigateEvent<Order>)=>{void e.id},onDataBinding:(e:GridBindingEvent<Order>)=>{void e.snapshot},onKeyDown:(e:GridKeyEvent)=>{if(e.key==='ArrowDown')return false}});
eventView.isBindingDeferred();eventView.resumeBinding();

import {createComboBox,type ChoiceBindingValue,type ComboBoxOptions} from '../dist/index.js';
const bindingOptions:ComboBoxOptions={items:[{value:0,label:'Zero',group:0},{value:'0',label:'Zero',group:'0'}],index:1,valuePrimitive:false,syncValueAndText:false};
const bindingCombo=createComboBox('#binding',bindingOptions);
const comboText:string=bindingCombo.value();
const projected:ChoiceBindingValue=bindingCombo.bindingValue();
const initialSelected:boolean=await bindingCombo.whenInitialSelection();
const stopBinding=bindingCombo.subscribeBinding((value:ChoiceBindingValue)=>{void value});stopBinding();
const initialChoice=createDropDownList('#initial',{value:0,text:'Pending label',index:1,valuePrimitive:true});void initialChoice.bindingValue();
void comboText;void projected;void initialSelected;
// @ts-expect-error sync option belongs to ComboBox, not AutoComplete
createAutoComplete('#auto',{syncValueAndText:false});
const separated=createAutoComplete('#auto',{separator:[', ','; '] as const,onChange:text=>text.toUpperCase()});
const textValue:string=separated.value();
// @ts-expect-error separators must be strings
createAutoComplete('#auto',{separator:[', ',1]});
// @ts-expect-error separator is exclusive to AutoComplete
createComboBox('#combo',{separator:', '});
import type {GridPager} from '../dist/index.js';
const pg:GridPager<Order>|undefined=grid.pager;
const currentPage:number|undefined=pg?.page();
await pg?.page(2);await pg?.pageSize(50);
const content:HTMLDivElement=grid.content;
const footer:HTMLTableSectionElement=grid.footer;
createDatePicker('#date',{dateInput:true,autoCorrectParts:false,autoAdjust:false,autoFill:true});
// @ts-expect-error dateInput only accepts boolean
createDatePicker('#date',{dateInput:'yes'});
import type {DateInterval,DateComponentType} from '../dist/index.js';
const modernType:DateComponentType='modern', minuteCadence:DateInterval={hour:2,minute:20,second:0};
createDateTimePicker('#time',{componentType:modernType,interval:minuteCadence});
createDateTimePicker('#time',{componentType:'modern',interval:{second:1}});
import type {GridNumericEditorOptions} from '../dist/index.js';
const exactMoney:GridNumericEditorOptions={decimals:2,min:0,max:10000,restrictDecimals:true,culture:'vi-VN'};
createGrid('#grid',{dataSource:source,columnResizeHandleWidth:18,columns:[{field:'amount',type:'number',numericEditor:exactMoney}]});
// @ts-expect-error numericEditor is declarative, no callbacks
createGrid('#grid',{dataSource:source,columns:[{field:'amount',type:'number',numericEditor:{onChange:()=>{}}}]});
import type {GridSourceOptions} from '../dist/index.js';
const sourceOpts:GridSourceOptions<Order>={autoBind:false};
await grid.setDataSource(source,sourceOpts);
await grid.setDataSource([{id:1,name:'Mới',amount:14,created:new Date(),status:'Pending'}]);
// @ts-expect-error autoBind must be boolean
await grid.setDataSource(source,{autoBind:'no'});

import type {OfflineDataRecord,OfflineDataState,OfflineStorageAdapter,DataSnapshot} from '../dist/index.js';
let cacheBlob:string|null=null,journalBlob:string|null=null;
const cacheAdapter:OfflineStorageAdapter={getItem:()=>cacheBlob,setItem:value=>{cacheBlob=value}};
const journalAdapter:OfflineStorageAdapter={getItem:()=>journalBlob,setItem:value=>{journalBlob=value},removeItem:()=>{journalBlob=null}};
const offline=new DataSource<Order>({read:async()=>({data:[],total:0,revision:'1'}),batch:true,commitBatch:async ({requestId})=>({requestId,status:'committed',revision:'2'}),offlineStorage:cacheAdapter,offlineEdits:true,offlineJournal:journalAdapter});
const marked:OfflineDataRecord<Order>[]=offline.offlineData();
const marker:OfflineDataState='update';
if(marked[0]){marked[0].__state__=marker;marked[0].amount=25;marked[0].created=new Date()}
const replaced:Promise<DataSnapshot<Order>>=offline.offlineData(marked);
const display:Order[]=offline.offlineView();
void replaced;void display;
// @ts-expect-error unsupported marker
offline.offlineData([{id:1,name:'A',amount:1,created:new Date(),status:'Mới',__state__:'delete'}]);

const odataSource=new DataSource<Order>({type:'odata-v4',transport:{read:'/odata/Orders'},schema:{model:{id:'id'}}});
const odata2=new DataSource<Order>({type:'odata',transport:{read:{url:'/odata/Orders',method:'GET'}}});
void odataSource;void odata2;
// @ts-expect-error SignalR not yet supported by native type
new DataSource<Order>({type:'signalr',transport:{read:'/hub'}});

const loaderKind:import('../dist/index.js').GridLoaderType='skeleton';
const gridMessages:import('../dist/index.js').GridMessages={noRecords:'Nothing',commands:{create:'Add',update:'Update'},details:{expand:'Open'}};
const loaderOptions:import('../dist/index.js').GridOptions<Order>={dataSource:[],columns:['id'],loaderType:loaderKind,messages:gridMessages,encodeTitles:false};
void loaderOptions;

const rowRenderer:import('../dist/index.js').GridRowTemplate<Order>=ctx=>({cells:{id:ctx.id,name:document.createTextNode(String(ctx.index))},className:'custom-row',dispose:()=>void ctx.signal.aborted});
const rowOptions:import('../dist/index.js').GridOptions<Order>={dataSource:[],columns:['id'],rowTemplate:rowRenderer,altRowTemplate:rowRenderer,pinnedRowTemplate:rowRenderer};
void rowOptions;

const mobileGridOptions:import('../dist/index.js').GridOptions<Order>={dataSource:[],columns:['id'],adaptiveMode:'auto'};
void mobileGridOptions;

const stackedOpts:import('../dist/index.js').GridOptions<Order>={dataSource:[],columns:['id'],dataLayoutMode:'stacked',stackedLayoutSettings:{cols:[120,'1fr',{width:'30%'}]}};
void stackedOpts;

import type {DataTransport,TransportParameterMap,TransportMutationRequest} from '../dist/index.js';
const sharedMapper:TransportParameterMap<TypedInvoice>=(...args)=>{
  if(args[1]==='read')return {offset:args[0].offset,take:args[0].take};
  return {payload:args[0],kind:args[1]};
};
const transportWithFactory:DataTransport<TypedInvoice>={
 parameterMap:sharedMapper,read:{url:q=>'/orders?offset='+q.offset,method:'POST'},
 create:{url:(r:Readonly<TransportMutationRequest<TypedInvoice>>)=>'/orders/'+r.id,method:'POST'},
 update:{url:r=>'/orders/'+r.id,method:'PATCH'},destroy:{url:r=>'/orders/'+r.id}
};
const mappedDs=new DataSource<TypedInvoice>({schema:typedSchema,transport:transportWithFactory});
void mappedDs;

const generatedIdentitySource=new DataSource<TypedInvoice>({schema:typedSchema,transport:{read:typedHttp,create:{url:'/orders',serverGeneratedId:true}}});
const serverCreate=generatedIdentitySource.add({amount:1,paid:false,date:new Date()});
const receipt=generatedIdentitySource.getLastMutationReceipt();
const assignedId:string|number|null|undefined=receipt?.id;
void serverCreate;void assignedId;

const bands:GridOptions<Order>={dataSource:source,columns:['id',{title:'Khách',columns:[{field:'name'},{title:'Chi tiết',columns:[{field:'created',type:'datetime'},'amount']}]}]};
createGrid('#bands',bands);
// @ts-expect-error header bands support only title and columns, not leaf field options
createGrid<Order>('#invalid-band',{dataSource:source,columns:[{title:'A',field:'id',columns:['name']}]});

const typedGroups=createGrid<Order>('#typed-groups',bands);
const groupState:import('../dist/index.js').GridColumnGroupState<Order>|undefined=typedGroups.getColumnGroups()[0];
if(groupState){const achieved:number=typedGroups.resizeColumnGroup(groupState.id,400);const changed:boolean=typedGroups.showColumnGroup(groupState.id,false);void achieved;void changed;}

const groupedExcelOptions:import('../dist/reports.js').ExcelOptions={groupedHeaders:true,freezeHeader:true,filterable:true};
const reportGroup:import('../dist/reports.js').ReportColumnGroup<Order>={title:'Khách',columns:['name',{title:'Thời gian',columns:['created']}]};
void groupedExcelOptions;void reportGroup;

const groupedPdfOptions:import('../dist/reports.js').PdfOptions={groupedHeaders:true,horizontalPageBreak:false,orientation:'landscape'};
void groupedPdfOptions;

import type {GridGroupExpansionIntent,GridGroupExpansionSource} from '../dist/index.js';
const groupIntentGrid=createGrid<Order>('#group-intent',{dataSource:source,columns:['status','amount'],groupable:true,
 onBeforeGroupExpand:(e:GridGroupExpansionIntent<Order>)=>{const activation:GridGroupExpansionSource=e.source;const count:number|undefined=e.group?.count;const element:HTMLTableRowElement|undefined=e.element;void activation;void count;void element;if(e.previousExpanded)e.preventDefault();},
 onBeforeGroupCollapse:e=>e.mode!=='remoteVirtual'});
const allowedGroup:boolean=groupIntentGrid.collapseGroup([{field:'status',value:'Mới'}]);
const logicalGroup:boolean=grid.setGroupExpanded([{field:'name',value:'An'}],true);
void allowedGroup;void logicalGroup;
// @ts-expect-error group intent callbacks must be synchronous
createGrid<Order>('#bad',{dataSource:source,columns:['status'],onBeforeGroupExpand:async()=>false});

import type {GridNoRecordsContext} from '../dist/index.js';
createGrid<Order>('#empty',{width:'calc(100% - 12px)',dataSource:source,columns:['id'],noRecords:{template:(ctx:GridNoRecordsContext<Order>)=>{const text=document.createTextNode(String(ctx.page??'virtual'));return {content:text,dispose:()=>{}}}}});
createGrid<Order>('#no-empty',{width:600,dataSource:source,columns:['id'],noRecords:false});
// @ts-expect-error noRecords renderer is synchronous
createGrid<Order>('#bad-empty',{dataSource:source,columns:['id'],noRecords:{template:async()=>''}});

import type {GridSize} from '../dist/index.js';
const gridSize:GridSize='small';
const compactGrid=createGrid<Order>('#small',{size:gridSize,dataSource:source,columns:['id','name']});
const currentDom:HTMLTableCellElement|undefined=compactGrid.current({id:1,field:'name'});
compactGrid.current();if(currentDom)compactGrid.current(currentDom);compactGrid.current(null);
// @ts-expect-error no invalid grid sizes
createGrid<Order>('#invalid-size',{size:'tiny',dataSource:source,columns:['id']});
// @ts-expect-error current field is a string path (runtime validates visibility)
compactGrid.current({id:1,field:3});

const ownedRows:HTMLTableRowElement[]=compactGrid.items();
const boundOrder:Order|undefined=compactGrid.dataItem(ownedRows[0]);
const idOrder:Order|undefined=compactGrid.dataItem(1);
void boundOrder;void idOrder;
// @ts-expect-error arbitrary DOM elements are not row bindings
compactGrid.dataItem(document.createElement('div'));

import type {GridScrollToItemContext,GridItemIndexResolver} from '../dist/index.js';
const resolveOrderIndex:GridItemIndexResolver<Order>=async(ctx:GridScrollToItemContext<Order>)=>{const id:import('../dist/index.js').RowId=ctx.id;const signal:AbortSignal=ctx.signal;void id;void signal;return ctx.total?0:null};
const goToOrder:Promise<boolean>=compactGrid.scrollToItem(1,resolveOrderIndex);void goToOrder;
// @ts-expect-error index must be a zero-based number or null, not string
compactGrid.scrollToItem(1,()=> '10');

const domRow:HTMLTableRowElement=compactGrid.items()[0];
const openedRow:boolean=compactGrid.editRow(domRow);
const openedCell:boolean=compactGrid.editCell(domRow.cells[0]);
const closedCell:Promise<boolean>=compactGrid.closeCell();
const cancelledRow:boolean=compactGrid.cancelRow();void openedRow;void openedCell;void closedCell;void cancelledRow;
// @ts-expect-error native DOM editCell accepts an exact TD, not arbitrary div
compactGrid.editCell(document.createElement('div'));
// @ts-expect-error ID overload needs a field
compactGrid.editCell(1);

import type {GridCopyOptions,GridMappedSelection} from '../dist/index.js';
const copyOpts:GridCopyOptions={delimiter:','};
const copyGrid=createGrid<Order>('#copy',{dataSource:source,columns:['id','name'],selectable:'multiple',allowCopy:copyOpts});
const selectionNodes:(HTMLTableRowElement|HTMLTableCellElement)[]=copyGrid.select();
copyGrid.select(copyGrid.items());const mappedSelected:GridMappedSelection<Order>[]=copyGrid.getSelectedData({mode:'mapped'});
const actualCopy:Promise<void>=copyGrid.copySelectionToClipboard(true);
void selectionNodes;void mappedSelected;void actualCopy;
// @ts-expect-error selector strings are not native DOM selection targets
copyGrid.select('tbody tr');
// @ts-expect-error headers argument is boolean
copyGrid.copySelectionToClipboard('yes');

import type {GridPasteMode,GridPasteOptions,GridPasteCreateContext,GridPastedEvent} from '../dist/index.js';
const pasteMode:GridPasteMode='insert';
const pasteOptions:GridPasteOptions<Order>={mode:pasteMode,startField:'name'};
const insertGrid=createGrid<Order>('#insert',{dataSource:source,columns:['id','name'],cellSelection:'multiple',allowPaste:true,pasteCreate:(ctx:GridPasteCreateContext<Order>)=>({id:100+ctx.index,name:'',amount:0,created:new Date(),status:'Mới'}),editable:true,onPasted:(e:GridPastedEvent<Order>)=>{const mode:GridPasteMode=e.type;void mode;e.items.map(x=>x.id)}});
insertGrid.setPasteMode(pasteMode);insertGrid.getPasteMode();insertGrid.pasteSelection('A\r\nB',pasteOptions);
// @ts-expect-error unknown paste mode
insertGrid.setPasteMode('append');

import type {GridBindingWindow,GridBindingWindowEntry,GridBoundEvent} from '../dist/index.js';
createGrid<Order>('#window-events',{dataSource:source,columns:['id','name'],onDataBinding:(e:GridBindingEvent<Order>)=>{const w:GridBindingWindow<Order>|undefined=e.window;if(w){const entry:GridBindingWindowEntry<Order>|undefined=w.entries[0];if(entry?.kind==='record'){const record:Order=entry.data;void record}if(!w.complete)e.preventDefault()}},onDataBound:(e:GridBoundEvent<Order>)=>{const n:number=e.window?.recordTotal??e.snapshot.total;void n}});

import type {GridPageOptions} from '../dist/index.js';
const compactPager:GridPageOptions={pageSizes:true,numeric:false,previousNext:false,alwaysVisible:false,input:true};
const reorder77=createGrid<Order>('#reorder77',{dataSource:source,columns:['id','name'],pageable:compactPager});
reorder77.reorderColumn(0,reorder77.columns[1]);reorder77.reorderColumn(1,'id');reorder77.reorderColumn('name',0);
// @ts-expect-error index-first overload requires a field string or column metadata
reorder77.reorderColumn(0,{field:99});

import type {GridSelectionChangeEvent} from '../dist/index.js';
createGrid<Order>('#change78',{dataSource:source,columns:['id','name'],cellSelection:'multiple',onChange:(e:GridSelectionChangeEvent<Order>)=>{if(e.kind==='cell'){const cells:HTMLTableCellElement[]=e.elements;void cells;e.selection.map(c=>c.field)}else{const rows:HTMLTableRowElement[]=e.elements;void rows;e.selection.map(id=>typeof id)}e.sender.select()}});

import type {GridColumnResizeEvent} from '../dist/index.js';
createGrid<Order>('#resize78',{dataSource:source,columns:['id','name'],onColumnResize:(e:GridColumnResizeEvent<Order>)=>{const n:number=e.newWidth;void n;e.sender.reorderColumn(0,e.column)}});

import type {DataRecordRef} from '../dist/index.js';
const ref79:DataRecordRef<Order>=source.at(0)!;source.indexOf(ref79);source.remove(ref79);source.pushDestroy([ref79,1]);source.pushMove(source.record(1)!,0);
// @ts-expect-error boolean is not a record reference
source.indexOf(true);

const choice80=createDropDownList('#choice80',{items:[{value:1,label:'Một'}]});
const nodes80:HTMLElement[]=choice80.items();const index80:number=choice80.select();choice80.select(nodes80[0]);choice80.select(item=>item.value===1);choice80.dataItem(nodes80[0]);void index80;
// @ts-expect-error no selector syntax
choice80.select('.xv-option');

const date81=createDatePicker('#date81');date81.value('29/02/2028');date81.value(new Date());date81.value(null);const value81:Date|null=date81.value();
const num81=createNumericTextBox('#num81');num81.value('1.234,56');num81.value(null);const n81:number|null=num81.value();
choice80.value(1);choice80.value(null);const id81=choice80.value();void value81;void n81;void id81;
// @ts-expect-error DatePicker value excludes numeric inputs
date81.value(123);
// @ts-expect-error NumericTextBox value excludes objects
num81.value({value:1});

const choice82=createDropDownList('#choice82',{delay:500,debounceMs:500,enable:false,disabled:true});choice82.enable();choice82.search('abc');
// @ts-expect-error delay must be a number
createDropDownList('#choice82',{delay:'500'});
// @ts-expect-error enable must be boolean
createDropDownList('#choice82',{enable:'yes'});

createDropDownList('#choice83',{height:180,virtual:{maxHeight:120}});
// @ts-expect-error height must be a number
createDropDownList('#choice83',{height:'180px'});

import type {ChoiceSelectingEvent} from '../dist/index.js';
createDropDownList('#choice84',{onSelecting:(e:ChoiceSelectingEvent)=>{const node:HTMLElement=e.item;const prevented:boolean=e.defaultPrevented;if(e.dataItem?.value===2)e.preventDefault();void node;void prevented;e.sender.items()}});

import type {WidgetOpeningEvent,DatePicker} from '../dist/index.js';
createDatePicker('#date85',{onOpening:(e:WidgetOpeningEvent<DatePicker>)=>{e.sender.value();e.preventDefault()}});
createDropDownList('#choice85',{onOpening:e=>{e.sender.items();const view:'date'|'suggestions'=e.view;void view;return false}});

createDatePicker('#date87',{onClosing:e=>{e.sender.value();if(e.reason==='keyboard')e.preventDefault()}});
createDropDownList('#choice87',{onClosing:e=>{e.sender.items();return e.reason!=='api'}});

const boundedPager:GridPageOptions={pageSize:10,adaptiveMode:'auto',pageSizes:[10,20,'all'],responsive:true,messages:{display:'{0}–{1} / {2}',all:'Tất cả',morePages:'Thêm trang'}};
await pg?.pageSize('all');
void boundedPager;

createDropDownList('#filter89',{filter:'none',items:[{value:1,label:'Một'}]});
createComboBox('#filter89-combo',{filter:'none',paged:choicePager});

const rangeFilterGrid:GridOptions<Order>={dataSource:source,columns:[{field:'amount',type:'number'}],filterable:{mode:'both',extra:true,operators:{number:{gte:'Từ',lte:'Đến',isnull:'Rỗng'}}}};void rangeFilterGrid;

createMultiSelect('#multi-limit',{maxSelectedItems:2,items:[{value:1,label:'One'}]});
createMultiSelect('#multi-limit-null',{maxSelectedItems:null});

const suggestFilterGrid:GridOptions<Order>={dataSource:source,columns:[{field:'customer',distinct:true}],filterable:{extra:true,distinctSuggestions:{minLength:2,take:20}}};void suggestFilterGrid;

import type {ChoiceDataBoundEvent} from '../dist/index.js';
createMultiSelect('#binding',{onDataBound(items,event:ChoiceDataBoundEvent){const total:number=event.total;const same=this===event.sender;void [items,total,same,event.range,event.source];
// @ts-expect-error immutable verified event snapshot
event.total=0;
// @ts-expect-error immutable event choice
if(event.items[0])event.items[0].label='bad';
}});

const logicalRemote=new DataSource<Order>({groupPaging:true,pageSize:20,group:[{field:'status',dir:'asc'}],read:async()=>({data:[],total:0}),groupedPageRead:async(q,signal)=>{signal.throwIfAborted();return {offset:q.offset,take:q.take,requestId:q.requestId,revision:'fixture',total:0,recordTotal:0,aggregates:{},rows:[]}}});
logicalRemote.getGroupPage();

import type {DateChangeEvent,NumericChangeEvent} from '../dist/index.js';
createDatePicker('#date-change',{onChange(value,e:DateChangeEvent){const same=this===e.sender;const previous:Date|null=e.previous;void [same,value,previous,e.source];
// @ts-expect-error immutable event property
e.value=null;
}});
createDateTimePicker('#time-change',{onChange(value,e){const date:Date|null=e.value;void [date,value,e.sender]}});
createNumericTextBox('#numeric-change',{onChange(value,e:NumericChangeEvent){const same=this===e.sender;const previous:number|null=e.previous;void [same,value,previous,e.source];
// @ts-expect-error immutable event property
e.previous=0;
}});

const inlineSuggested:GridOptions<Order>={dataSource:source,columns:[{field:'name',distinct:true}],filterable:{mode:'both',distinctSuggestions:{mode:'row',minLength:2,take:20}}};void inlineSuggested;
// @ts-expect-error unsupported distinct suggestions placement
const badInline:GridOptions<Order>={dataSource:source,columns:['name'],filterable:{distinctSuggestions:{mode:'none'}}};void badInline;

import type {ChoiceFooterContext} from '../dist/index.js';
createDropDownList('#footer-context',{footerTemplate:function(e:ChoiceFooterContext){const total:number|null=e.total;const same=this===e.instance;void [same,e.source,e.status,e.loaded,e.term];
// @ts-expect-error verified total is readonly
e.total=1;
return total===null?'Tìm kiếm':String(total);
}});
createMultiSelect('#footer-node',{footerTemplate:()=>document.createElement('span')});
createAutoComplete('#footer-static',{footerTemplate:'literal'});

const groupEventGrid:GridOptions<Order>={columns:['name'],dataSource:source,onBeforeGroupExpand(e){const same=this===e.sender,el:HTMLTableRowElement|undefined=e.element,field=e.group?.field,complete=e.group?.itemsComplete;e.preventDefault();const veto:boolean=e.defaultPrevented;void [same,el,field,complete,veto]}};
void groupEventGrid;

import type {ChoiceChangeEvent} from '../dist/index.js';
createMultiSelect('#committed-change',{onChange(value,event:ChoiceChangeEvent<(string|number)[]>){
 const old:readonly (string|number)[]=event.previous;
 const next:readonly (string|number)[]=event.value;
 value.push(1);
 const sender=this===event.sender;void [old,next,sender,event.source];
}});
createAutoComplete('#committed-text',{onChange(value,event:ChoiceChangeEvent<string>){
 const text:string=event.value;void [value,text,event.previous,this===event.sender];
}});

import type {DatePopupView,DatePopupEvent} from '../dist/index.js';
const dateViews=createDateTimePicker('#date-views',{onOpening(e){const same=this===e.sender;void same},onClosing(e){if(e.view==='time')e.preventDefault()},onOpen(e:DatePopupEvent){const view:DatePopupView=e.view;void [view,this===e.sender]},onClose(e){void e.view}});
dateViews.open('time');dateViews.close('date');dateViews.toggle('time');dateViews.toggle(true);dateViews.open();dateViews.close();const dateView:DatePopupView|null=dateViews.popupView();const timeOpen:boolean=dateViews.isOpen('time');void [dateView,timeOpen];

import type {DateKeydownEvent} from '../dist/index.js';
createDatePicker('#date-keydown',{onKeyDown(original:KeyboardEvent,e:DateKeydownEvent){const same=this===e.sender&&e.originalEvent===original;void same;if(e.key==='ArrowRight')e.preventKendoKeydown=true},onKendoKeydown(e){const view:'input'|'date'|'time'=e.view;void view;if(e.altKey)e.preventDefault()}});
createDateTimePicker('#date-time-keydown',{onKendoKeydown(e){if(e.key==='ArrowDown')e.preventKendoKeydown=true;void [e.keyCode,e.originalEvent,e.defaultPrevented,this===e.sender]}});

import type {PopupCollision} from '../dist/index.js';
const fitFlip:PopupCollision='fit flip';
createDropDownList('#portal-choice',{popup:{appendTo:document.body,collision:fitFlip,origin:'bottom right',position:'top left'}});
createMultiSelect('#portal-multi',{popup:{appendTo:'#popup-layer',collision:'flip'}});
createDateTimePicker('#portal-date',{popup:{appendTo:'#popup-layer',collision:'flip fit'}});
// @ts-expect-error collision accepts only supported fit/flip tokens
createDatePicker('#bad-collision',{popup:{collision:'reposition'}});
// @ts-expect-error a portal target is a same-document HTMLElement or selector
createDropDownList('#bad-portal',{popup:{appendTo:3}});

// Exact text selection uses the native typed silent setter and explicit bounded async lookup.
const alpha104Text: string = initialChoice.text("Hà Nội");
const alpha104Lookup: Promise<boolean> = initialChoice.setText("Hà Nội");
const alpha104ComboText: string = bindingCombo.text("Custom");
void [alpha104Text, alpha104Lookup, alpha104ComboText];

// Logical group paging persisted expansion, explicit verified commit callback.
const alpha105Groups: GridStateGroupPath<Order>[] = savedGridState.expandedGroups ?? [];
void alpha105Groups;
void logicalRemote.setQuery({offset:0},{expandedGroups:[[{field:"status",value:"Pending"}]],onGroupRestoreCommitted:()=>{}});

// Canonical Kendo-style dependent change is typed, with existing legacy callback unchanged.
createDropDownList('#canonical-dropdown',{change(event){
 const value:string|number|null=event.value;const source:import('../dist/index.js').ChoiceChangeSource=event.source;
 const same=this===event.sender;void [value,source,same,event.previous];
},onChange(value,event){void [value,event.sender]}});
createComboBox('#canonical-combo',{change(event){
 const text:string=event.value;const id:string|number|undefined=event.dataValue;
 void [text,id,event.previousDataValue,this===event.sender];
}});
// @ts-expect-error Canonical migration option is only implemented for DropDownList/ComboBox.
createMultiSelect('#canonical-invalid',{change(){}});

import type {ChoiceHeaderTemplate} from '../dist/index.js';
const interactiveHeader:ChoiceHeaderTemplate=function(){const b=document.createElement('button');b.type='button';b.addEventListener('click',()=>this.clear());return b};
createDropDownList('#head1',{headerTemplate:interactiveHeader});createComboBox('#head2',{headerTemplate:interactiveHeader});createMultiSelect('#head3',{headerTemplate:interactiveHeader});createAutoComplete('#head4',{headerTemplate:interactiveHeader});

import type {GridPinnableOptions} from '../dist/index.js';
const persistentPins:GridPinnableOptions<{id:number;amount:number}>={top:[1],bottom:[2],pinRowLocation:'both',isRowPinnable:e=>e.dataItem.amount>0};
createGrid('#pins',{dataSource:[{id:1,amount:2},{id:2,amount:3}],columns:['id','amount'],pinnable:persistentPins});

const typedInplaceRows=[{id:1,amount:2,date:new Date('2024-12-31')}];
const typedInplace=new DataSource({data:typedInplaceRows,inPlaceSort:true,schema:{model:{id:'id',fields:{amount:{type:'number'},date:{type:'date'}}}}});void typedInplace.sort([{field:'date',dir:'asc'}]);

// Atomic authoritative local push batches, typed IDs and actual sender context.
import {type DataSourcePushEvent,type PushUpdateOptions,type PushRevision} from '../dist/index.js';
const pushSource=DataSource.create([{id:1,name:'One'},{id:2,name:'Two'}]);
void pushSource.pushInsert(0,[{id:3,name:'Three'},{id:4,name:'Four'}]);
void pushSource.pushMove(0,[pushSource.record(1)!]);void pushSource.pushMove(1,0);void pushSource.pushMoveAt(0,2);
const pushOptions:PushUpdateOptions={upsert:true};void pushSource.pushUpdate({id:9,name:'Nine'},pushOptions);
pushSource.on('push',function(e){const sender:typeof pushSource=this;const event:DataSourcePushEvent<{id:number;name:string}>=e;const name:string=event.items[0].name;void sender;void name;});
const proof:PushRevision={baseRevision:'r1',revision:'r2'};void pushSource.pushCreate({id:5,name:'Five'},proof);void pushSource.pushUpdate({id:5},{revision:proof});void pushSource.pushDestroy([5],proof);void pushSource.pushInsert(0,{id:5,name:'Five'},proof);void pushSource.pushMove(0,[5],proof);void pushSource.pushMoveAt(0,5,proof);
// @ts-expect-error incomplete revision proof
void pushSource.pushCreate({id:5,name:'Five'},{baseRevision:'r1'});
// @ts-expect-error invalid upsert flag
void pushSource.pushUpdate({id:9,name:'Nine'},{upsert:'yes'});

// Exact Date initialization and bounded native seconds formats.
import {type DateTimeFormat,type DateOptions,type DateTimeOptions} from '../dist/index.js';
const preciseDateOptions:DateOptions={value:new Date(2028,1,15),format:'yyyy-MM-dd'};
const preciseTimeFormat:DateTimeFormat='hh:mm:ss tt';
const preciseTimeOptions:DateTimeOptions={value:new Date(2028,1,15,10,30,45,789),timeFormat:preciseTimeFormat,interval:15};
createDatePicker('#date-precision',preciseDateOptions);
createDateTimePicker('#time-precision',preciseTimeOptions);
// @ts-expect-error arbitrary unimplemented time mask
createDateTimePicker('#bad-precision',{timeFormat:'mm:ss.fff'});
// @ts-expect-error initialization uses Date, not string
createDatePicker('#bad-initial-date',{value:'2028-02-15'});

// Decimal factor uses stored Number precision and only scales focused edit value.
const factorNumeric=createNumericTextBox('#decimal-factor',{factor:2.5,decimals:2,step:.01,restrictDecimals:true,value:1.23});
factorNumeric.value('1.25');const factorValue:number|null=factorNumeric.value();void factorValue;
createNumericTextBox('#fraction-factor',{factor:.25});
createNumericTextBox('#tiny-factor',{factor:Number.MIN_VALUE});
// @ts-expect-error factor is a Number, not a localized string
createNumericTextBox('#bad-factor',{factor:'2.5'});

import type {ChoiceSelectAllChangeEvent} from '../dist/index.js';
createMultiSelect('#bulk-event',{selectAll:true,checkboxes:true,selectAllChange(e:ChoiceSelectAllChangeEvent){
 const checked:boolean=e.checked, scope:'loaded'|'source'=e.scope; this.value(); e.sender.value(); if(!e.defaultAvailable)e.preventDefault(); void checked; void scope;
},onSelectAllChange(e){e.ids.map(String)}});

import type {GridRowReorderEvent} from '../dist/index.js';
createGrid<Order>('#reorder',{dataSource:source,columns:['id'],selectable:'multiple',reorderable:{rows:true,columns:true}, rowReorder(e:GridRowReorderEvent<Order>){ const old:number=e.oldSourceIndex; e.row.getBoundingClientRect(); e.rows.map(r=>r.dataset.rowKey); this.getSelection(); e.sender.getSelection(); if(old===0)e.preventDefault(); }});

import type {GridColumnLockEvent} from '../dist/index.js';
const frozenGrid=createGrid<Order>('#frozen',{dataSource:source,columns:[{field:'id',locked:true,lockable:false},{field:'name',lockable:true}],columnLock(e:GridColumnLockEvent<Order>){const locked:boolean=e.locked; this.getColumns(); e.sender.getColumns(); e.column.field;void locked},columnUnlock(e){e.previousLocked;}});
frozenGrid.lockColumn(1);frozenGrid.unlockColumn('name');

import type {GridColumnStickyEvent} from '../dist/index.js';
const stickyGrid=createGrid<Order>('#sticky',{dataSource:source,columns:[{field:'id',locked:true},{field:'name',sticky:true,stickable:true}],columnStick(e:GridColumnStickyEvent<Order>){this.getStickyColumns();e.sender.getStickyColumns();e.column.field;},columnUnstick(e){e.previousSticky;}});
stickyGrid.stickColumn(1);stickyGrid.unstickColumn('name');

// Shared form contract is structural, not a fake universal widget class.
import type {InputAppearanceOptions,InputFieldOptions,WidgetLifecycle,ValueWidget,ValidatedValueWidget,WidgetValueChangeEvent} from '../dist/index.js';
const sharedAppearance: InputAppearanceOptions={size:'large',rounded:'medium',fillMode:'outline',inputMode:'text'};
const sharedOptions: InputFieldOptions={...sharedAppearance,readonly:false,disabled:false,label:'Field'};
const dateShared:ValidatedValueWidget<Date|null>=createDatePicker('#date',sharedOptions);
const numericShared:ValidatedValueWidget<number|null>=createNumericTextBox('#numeric',sharedOptions);
const multiShared:ValueWidget<import('../dist/index.js').ChoiceValue[]>=createMultiSelect('#multi',{...sharedOptions,items:[{value:1,label:'One'}]});
const lifecycle:WidgetLifecycle[]=[dateShared,numericShared,multiShared];lifecycle.forEach(w=>w.enable(false));
numericShared.setValue(12.5,true);dateShared.setValue(new Date());multiShared.setValue([1]);
// @ts-expect-error shared numeric value remains strictly numeric
numericShared.setValue(new Date());
// @ts-expect-error shared appearance must not inject a value or data source into Grid
const badAppearance:InputAppearanceOptions={value:1};
const sharedGridOpts:GridOptions<Order>={dataSource:source,inputAppearance:sharedAppearance,columns:[{field:'name',inputAppearance:{rounded:'full'}},{field:'amount',type:'number',numericEditor:{inputMode:'decimal'}}]};
const genericChange=(event:WidgetValueChangeEvent<ValidatedValueWidget<number|null>,number|null,'input'>)=>event.sender.value();
void [badAppearance,sharedGridOpts,genericChange];

import type {InputFieldPatch,FieldConfigurable,ConfigurableValueWidget} from '../dist/index.js';
const livePatch:InputFieldPatch={size:'small',rounded:null,placeholder:'Nhập…',readonly:true,disabled:null};
const liveDate=createDatePicker('#date',{value:new Date()});
const liveFields:FieldConfigurable[]=[liveDate,createNumericTextBox('#numeric'),createMultiSelect('#multi')];
liveFields.forEach(w=>w.setFieldOptions(livePatch));
const liveChoices:ConfigurableValueWidget<import('../dist/index.js').ChoiceValue[]>=createMultiSelect('#multi');
liveChoices.setFieldOptions({inputMode:'search'});liveChoices.setValue([1]);liveDate.setOptions({label:'Ngày giao'});
const datePatch:import('../dist/index.js').DateOptionsPatch={format:'D',culture:'fr-FR',dateInput:true,value:new Date(),messages:{dateInput:{month:'Mois'}}};
const dateReset:import('../dist/index.js').DateSetOptionsConfig={valueMode:'initial'};liveDate.setOptions(datePatch,dateReset);
// @ts-expect-error date live patch cannot inject a data source
liveDate.setOptions({dataSource:[]});
// @ts-expect-error explicit Date/null value required for configuration patch
liveDate.setOptions({value:17});
// @ts-expect-error live patch cannot inject incompatible component options
liveChoices.setFieldOptions({format:'dd/MM/yyyy'});
// A121 ValueWidget remains structurally valid without implementing live patch methods.
const structuralOnly:ValueWidget<number|null>={element:document.createElement('div'),input:document.createElement('input'),focus(){},enable(){},setReadonly(){},readonly(){},destroy(){},value(){return null},setValue(){}};
void structuralOnly;

// Scoped composable date options (not arbitrary widget constructor options).
const dateFieldPreset: import('../dist/index.js').GridDateInputOptions={format:'yyyy-MM-dd',timeFormat:'HH:mm:ss',componentType:'modern',interval:{minute:5,second:5},min:new Date(2028,0,1),disableDates:[new Date(2028,0,2)]};
const dateFieldColumn: import('../dist/index.js').GridColumn<{stamp:Date}>={field:'stamp',type:'datetime',dateEditor:dateFieldPreset,dateFilter:{format:'dd/MM/yyyy'}};void dateFieldColumn;
// @ts-expect-error callback injection belongs to the owning Grid, not the preset
const badDatePreset: import('../dist/index.js').GridDateInputOptions={onChange:()=>{}};void badDatePreset;
// @ts-expect-error arbitrary string is not a native date format
const badDateFormat: import('../dist/index.js').GridDateInputOptions={format:'M/d/y'};void badDateFormat;

const nativePopupSearch: import('../dist/index.js').DropDownListOptions={filter:'contains',filterPlacement:'popup',filterTitle:'Tìm sản phẩm',adaptiveMode:'auto'};
const nativeFilterPlacement:import('../dist/index.js').ChoiceFilterPlacement='popup';void nativeFilterPlacement;
const popupSearchWidget=import('../dist/index.js').then(x=>x.createDropDownList(document.createElement('div'),nativePopupSearch));
popupSearchWidget.then(w=>{const field:HTMLInputElement|undefined=w.filterInput;void field;w.destroy()});
// @ts-expect-error independent placement only applies to DropDownList
const invalidPopupChoice:import('../dist/index.js').ComboBoxOptions={filterPlacement:'popup'};void invalidPopupChoice;

const numericLivePatch:import('../dist/index.js').NumericOptionsPatch={min:null,max:500,decimals:3,factor:2.5,step:0.005,culture:'en-US',format:'c2',currency:'USD',size:'large',readonly:null};
const numericLiveShape=(w:import('../dist/index.js').NumericTextBox)=>{w.setOptions(numericLivePatch);const current:number|null|undefined=w.options.value;void current;
// @ts-expect-error options must not inject new raw values, use setValue
w.setOptions({value:5});
// @ts-expect-error detached getter is read-only in TypeScript
w.options.value=5;
};void numericLiveShape;

const groupedMenu:import('../dist/index.js').GridColumnMenuOptions={sortable:false,filterable:true,adaptiveMode:'auto',columns:{sort:'asc',groups:[{title:'Đơn hàng',columns:['Số tiền']}]},messages:{buttonTitle:'Tùy chọn {0}',settings:'Cấu hình'}};
createGrid<Order>('#menu',{dataSource:source,columns:[{field:'amount',title:'Số tiền',menu:true},{field:'name',columnMenu:false}],columnMenu:groupedMenu});
createGrid<Order>('#noMenu',{dataSource:source,columns:['id'],columnMenu:false});
// @ts-expect-error unknown component type is not supported
const unsupportedMenu:import('../dist/index.js').GridColumnMenuOptions={componentType:'unknown'};void unsupportedMenu;
// @ts-expect-error invalid visibility-list sort
const invalidMenuSort:import('../dist/index.js').GridColumnMenuVisibilityOptions={sort:'up'};void invalidMenuSort;


const toolbarAction:import('../dist/index.js').ToolbarActionItem<import('../dist/index.js').Grid<Order>>={name:'checkOrder',text:'Kiểm tra',async action(event){const sender:import('../dist/index.js').Grid<Order>=event.sender;this===sender;event.signal.throwIfAborted();sender.dataSource.data().map(row=>row.amount)}};
const toolbarConfig:import('../dist/index.js').GridToolbarOptions<Order>={items:[{name:'create',text:'Thêm đơn'},'search',{type:'separator'},toolbarAction,{type:'spacer'},'save','csv']};
createGrid<Order>('#commands',{dataSource:source,columns:['id','name','amount'],toolbar:toolbarConfig});
createGrid<Order>('#array-commands',{dataSource:source,columns:['id','name'],toolbar:['search','refresh']});
// @ts-expect-error proprietary toolbar overflow option is not supported
const unsupportedToolbar:import('../dist/index.js').GridToolbarOptions<Order>={items:['create'],overflow:'menu'};void unsupportedToolbar;
// @ts-expect-error arbitrary markup/template is not a supported native item
const unsupportedToolbarTemplate:import('../dist/index.js').GridToolbarItem<Order>={name:'custom',template:'<b>unsafe</b>'};void unsupportedToolbarTemplate;


const commonChoiceMessages:import('../dist/index.js').ChoiceMessages={filterInputPlaceholder:'Tìm món',noData:'Không có',clear:'Xóa',deleteTag:'Gỡ',downArrow:'Mở lựa chọn',selectAll:'Chọn mục',singleTag:'mục trong giỏ'};
const localChoiceOptions={items:[{value:1,label:'One'}],messages:commonChoiceMessages};
createAutoComplete('#shared-auto',localChoiceOptions);createMultiSelect('#shared-multi',{...localChoiceOptions,tagMode:'single',clearButton:true});
createGrid<Order>('#shared-grid',{dataSource:source,columns:['id',{field:'status',choiceMessages:{noData:'Không có trạng thái'}}],choiceMessages:commonChoiceMessages});
// @ts-expect-error messages must be literal strings
const wrongChoiceMessage:import('../dist/index.js').ChoiceMessages={singleTag:1};void wrongChoiceMessage;
// @ts-expect-error unknown localization key
const unknownChoiceMessage:import('../dist/index.js').ChoiceMessages={ arbitrary:'no' };void unknownChoiceMessage;

import type {ChoiceRefreshMode,ChoiceRefreshOptions} from '../dist/index.js';
const choiceRefreshMode:ChoiceRefreshMode='repaint',choiceRefreshOptions:ChoiceRefreshOptions={read:false};
const repaintDrop=createDropDownList('#rp',{items:[],refreshMode:choiceRefreshMode});
const repaintMulti=createMultiSelect('#rm',{items:[],refreshMode:choiceRefreshMode});
const repaintAuto=createAutoComplete('#ra',{items:[],refreshMode:choiceRefreshMode});
const repaintCombo=createComboBox('#rc',{items:[],refreshMode:choiceRefreshMode});
for(const widget of [repaintDrop,repaintMulti,repaintAuto,repaintCombo]){widget.repaint();void widget.refresh(choiceRefreshOptions);void widget.refresh({read:true})}
// @ts-expect-error Only explicit boolean read option
void repaintDrop.refresh({read:'false'});
// @ts-expect-error Invalid interoperable mode
createComboBox('#bad',{items:[],refreshMode:'auto'});

import type {DataQueryOptions,DataQuerySort,DataQueryGroup} from '../dist/index.js';
const migratedSort:DataQuerySort<TypedInvoice>={field:'date'};
const migratedGroup:DataQueryGroup<TypedInvoice>={field:'paid',aggregates:[{field:'amount',aggregate:'sum'}] as const};
const migratedQuery:DataQueryOptions<TypedInvoice>={page:2,pageSize:20,sort:migratedSort,group:migratedGroup,filter:[{field:'date',operator:'gte',value:new Date()}],aggregate:{field:'id',aggregate:'count'}};
void typedDs.queryData(migratedQuery);void typedDs.queryData({});const existingDescriptor=typedDs.query;void existingDescriptor.take;
// @ts-expect-error Page size must be numeric
void typedDs.queryData({pageSize:'all'});
// @ts-expect-error Executable comparator is not a supported descriptor
void typedDs.queryData({sort:{field:'id',compare:()=>0}});
// @ts-expect-error Unsupported root field
void typedDs.queryData({take:20});

import {toCsvWithReport,type GridCsvConfig,type CsvLimitReport,type CsvFormatOptions} from '../dist/index.js';
const csvConfig:GridCsvConfig={fileName:'orders.csv',allPages:true,remoteAllLimit:500,delimiter:'|',lineSeparator:'\n',maxRows:100,maxCellLength:32767,maxColumns:20,limitMode:'truncate',includeUTF8BOM:false,preventFormulaInjection:true};
const csvGrid=createGrid('#csv',{dataSource:[{id:1,name:'A'}],columns:['id','name'],csv:csvConfig,onCsvExport:e=>{const limits:Readonly<CsvLimitReport>|undefined=e.limits;void limits}});
void csvGrid.saveAsCSV({allPages:true,scope:'all',remoteAllLimit:100,download:false});void csvGrid.exportCsv({scope:'page',maxColumns:1});const csvFormat:CsvFormatOptions={delimiter:';',lineSeparator:'\r\n',maxRows:1};const csvResult=toCsvWithReport([{id:1}],['id'],csvFormat);const omitted:number=csvResult.limits.omittedRows;void omitted;
// @ts-expect-error Grid intentionally does not send files to arbitrary proxies
createGrid('#csv-bad',{dataSource:[{id:1}],columns:['id'],csv:{proxyURL:'/save'}});
// @ts-expect-error Only explicit reject or truncate
void csvGrid.saveAsCSV({limitMode:'silent'});

// Alpha.132: typed grouping declaration and exact native full-group footer context.
import type { GridGroupableOptions, GridColumnGroupableOptions, GridGroupFooterContext, GridGroupAggregateName } from '../dist/index.js';
const groupingConfig:GridGroupableOptions={enabled:true,sort:{dir:'desc'},messages:{empty:'Kéo cột'},footer:true,showFooter:true,stickyHeaders:true,stickyFooters:true};
const groupDirection:GridColumnGroupableOptions={sort:{dir:'asc'}};
const groupOperations:readonly GridGroupAggregateName[]=['count','sum','average'];
createGrid<Order>('#native-group-totals',{dataSource:source,groupable:groupingConfig,columns:[
 {field:'status',groupable:groupDirection},{field:'amount',aggregates:groupOperations,groupable:false,groupFooterTemplate:(ctx:GridGroupFooterContext<Order>)=>String(ctx.values.sum??'—')}
]});
// @ts-expect-error arbitrary comparator cannot be serialized into a provider query
const invalidGroupSort:GridGroupableOptions={sort:{compare:()=>0}};
// @ts-expect-error invalid names are rejected
const invalidGroupAggregate:GridGroupAggregateName='median';
void invalidGroupSort;void invalidGroupAggregate;

// @ts-expect-error sticky flags must be boolean
const invalidStickyGroup:GridGroupableOptions={stickyHeaders:'yes'};
void invalidStickyGroup;

import type {DateMessages,DateInputMessages} from '../dist/index.js';
const nativeDateText:DateInputMessages={day:'Ngày',dayperiod:'Buổi',hour:'Giờ',minute:'Phút',month:'Tháng',second:'Giây',weekday:'Thứ',year:'Năm'};
const sharedDateText:DateMessages={dateInput:nativeDateText,weekColumnHeader:'Số tuần',week:'Tuần'};
const dateTextColumn:import('../dist/index.js').GridColumn<{date:Date}>={field:'date',type:'date',dateMessages:sharedDateText,dateEditor:{dateInput:true,messages:{dateInput:{day:'Ngày sửa'}}},dateFilter:{dateInput:true,messages:{weekColumnHeader:'Tuần lọc'}}};
const dateTextGrid:import('../dist/index.js').GridOptions<{date:Date}>={dataSource:[],columns:[dateTextColumn],dateMessages:sharedDateText};void dateTextGrid;
// @ts-expect-error nested messages are literal text, not callback template
const invalidDateMessage:DateMessages={dateInput:{day:()=> 'Ngày'}};void invalidDateMessage;

import type {GridRowReorderOptions,GridReorderableOptions} from '../dist/index.js';
const rowDropOptions:GridRowReorderOptions={dropGroup:'orders',clickMoveClick:true};
const rowDropConfig:GridReorderableOptions={rows:rowDropOptions,columns:true};
createGrid<Order>('#external',{dataSource:source,columns:['id'],reorderable:rowDropConfig,rowReorder(e:GridRowReorderEvent<Order>){const external:boolean=e.external,records:readonly object[]=e.records,index:number=e.insertIndex;void [external,records,index,e.sourceGrid];e.preventDefault();}});
// @ts-expect-error external groups must be explicitly named
const invalidRowDrop:GridRowReorderOptions={dropGroup:true};void invalidRowDrop;
// @ts-expect-error clickMoveClick is a boolean
const invalidRowGesture:GridRowReorderOptions={clickMoveClick:'yes'};void invalidRowGesture;

// Alpha.136 first-party optional native report methods and shared config.
import {enableGridReports,type GridReportConfig,type GridExcelExportOptions,type GridPdfExportOptions} from '../dist/reports.js';
const sharedReport:GridReportConfig={allPages:true,remoteAllLimit:1000};
const reportGrid=createGrid<Order>('#report-methods',{dataSource:source,columns:['id','name','amount'],excel:{...sharedReport,fileName:'orders.xlsx'},pdf:{...sharedReport,title:'Đơn hàng'},excelExport(e){const sender:typeof reportGrid=this;e.rows[0]?.amount;e.options.sheetName='Đơn hàng';e.preventDefault()},pdfExport(e){const completion:Promise<Uint8Array>|undefined=e.promise;completion?.then(bytes=>bytes.byteLength);e.options.orientation='landscape'}});
const unregisterReports=enableGridReports(reportGrid);
const xlsxOptions:GridExcelExportOptions<Order>={scope:'page',columns:[{field:'amount',exportValue:row=>row.amount}],download:false};
const pdfOptions:GridPdfExportOptions<Order>={allPages:false,landscape:true,download:false};
const reportXlsx:Promise<Uint8Array>=reportGrid.saveAsExcel(xlsxOptions);const reportPdf:Promise<Uint8Array>=reportGrid.saveAsPDF(pdfOptions);unregisterReports();
// @ts-expect-error invalid report scope
reportGrid.saveAsExcel({scope:'unbounded'});
// @ts-expect-error allPages must be boolean
reportGrid.saveAsPDF({allPages:'yes'});

// Application-owned server invalidation subscription, typed lifecycle and compatibility.
import type {DataPushOptions,DataPushState,DataPushSubscription,DataPushSubscribe,DataPushDelta} from '../dist/index.js';
const typedRevisionPush:DataPushOptions<{id:number;name:string}>={mode:'revision',subscribe(ctx){const delta:DataPushDelta<{id:number;name:string}>={kind:'update',rows:{id:1},revision:{baseRevision:'r1',revision:'r2'}};const applied:Promise<boolean>=ctx.apply(delta);void applied;
// @ts-expect-error invalid revision token
void ctx.apply({kind:'create',rows:{id:1,name:'One'},revision:{baseRevision:'r1',revision:2}});}};void typedRevisionPush;
const subscribePush:DataPushSubscribe=(ctx:DataPushSubscription)=>{const socket=new EventSource('/api/changes');socket.onmessage=()=>ctx.invalidate();ctx.signal.addEventListener('abort',()=>socket.close(),{once:true});return ()=>socket.close()};
const remotePushOptions:DataPushOptions={subscribe:subscribePush,debounceMs:250,maxWaitMs:1200,onStateChange:(s:DataPushState)=>{const pending:boolean=s.pending;void pending;}};
const pushed=new DataSource<Order>({transport:{read:{url:'/api/orders',method:'POST'},push:remotePushOptions},pageSize:25});
const pushState:DataPushState=pushed.getPushState();const releasePush=pushed.holdPush();releasePush();pushed.retryPush();pushed.isPushRefreshing();void pushState;
// @ts-expect-error subscription must be synchronous, not return a Promise
const badPush:DataPushSubscribe=async(ctx)=>{ctx.invalidate()};
// @ts-expect-error invalid callback type
const badPushOptions:DataPushOptions={subscribe:subscribePush,onStateChange:'log'};

// Custom display patterns accept validated authored strings, never numbers/functions.
import {createNumericFormatter,type NumericDisplayOptions,type GridNumericFilterOptions,type NumericFormat} from '../dist/index.js';
const customPattern:NumericFormat="#,##0.00;(#,##0.00);'Không phát sinh'";
const displaySettings:NumericDisplayOptions={format:customPattern,culture:'vi-VN'};
const moneyDisplay=createNumericFormatter(displaySettings);const displayText:string=moneyDisplay(-1234.565);
const numericThreshold:GridNumericFilterOptions={format:'0.00%',culture:'vi-VN',factor:100,decimals:4,step:.0001};
createGrid<Order>('#custom-numeric-grid',{dataSource:source,columns:[{field:'amount',type:'number',format:v=>moneyDisplay(v as number),numericEditor:{format:customPattern},numericFilter:numericThreshold}],filterable:{mode:'both'}});
createNumericTextBox('#exact-threshold',{format:'0.00E+00',rejectRoundedInput:true});
void displayText;
// @ts-expect-error custom format must be a string
createNumericFormatter({format:12});
// @ts-expect-error filtering never permits silent clamping
const badThreshold:GridNumericFilterOptions={autoAdjust:true};

// Alpha.139 shared adornment types: one typed factory across every native choice/number.
import type {InputAdornment,InputAdornmentContext,InputAdornmentIcon,InputAdornmentState} from '../dist/index.js';
const sharedIcon:InputAdornmentIcon={name:'gear',variant:'duotone'};
const sharedAction:InputAdornment={icon:sharedIcon,separator:false,render(ctx:InputAdornmentContext){
 const host=document.createElement('div');const state:Readonly<InputAdornmentState>=ctx.getState();
 // @ts-expect-error context lifetime functions are readonly
 ctx.getState=()=>state;
 const child=ctx.own(createNumericTextBox(host,{value:1,readonly:state.readonly}));child.setValue(2);
 ctx.signal.addEventListener('abort',()=>{}, {once:true});return host;
}};
createNumericTextBox('#amount',{prefixOptions:sharedAction,suffixOptions:{icon:'search'}});
createAutoComplete('#auto',{prefixOptions:sharedAction});
createComboBox('#combo',{suffixOptions:sharedAction});
createDropDownList('#drop',{prefixOptions:sharedAction});
createMultiSelect('#multi',{suffixOptions:sharedAction});
// @ts-expect-error native icon variant is bounded
const invalidAdornment:InputAdornment={icon:{name:'gear',variant:'wire'}};
// @ts-expect-error native factory cannot return arbitrary object
const invalidFactory:InputAdornment={render:()=>({html:'<b>'})};

// Alpha.140: explicit stable native model overload, detached default and strict ID.
import type {DataRecordLookupOptions, RecordHandle} from '../dist/index.js';
const lookupOptions:DataRecordLookupOptions={model:true};
const detachedOrder:Order|undefined=source.get(1);
const detachedAt:Order|undefined=source.at(0);
const stableModel:RecordHandle<Order>|undefined=source.get(1,lookupOptions);
const stableAt:RecordHandle<Order>|undefined=source.at(0,{model:true});
if(stableModel){source.indexOf(stableModel);source.remove(stableModel);stableModel.patch({amount:30});}
void [detachedOrder,detachedAt,stableAt];
// @ts-expect-error explicit literal true only
source.get(1,{model:false});
// @ts-expect-error invalid identity
source.get({});
// @ts-expect-error default get is a record, not the native model
const wrongModel:RecordHandle<Order>|undefined=source.get(1);

// Alpha.141: canonical explicit maxSelectedItems is nullable, independent of
// provider per-request capacity. Label resolution rounds are explicitly bounded.
import type {ChoiceResolveSelectionOptions} from '../dist/index.js';
const largeChoice=createMultiSelect('#staff',{maxSelectedItems:null,tagMode:'single',paged:{read:async()=>({items:[],total:0}),resolveValues:async(ids,signal)=>{signal.throwIfAborted();return ids.map(value=>({value,label:String(value)}))}}});
largeChoice.setValue([1,'1']);const resolveOptions:ChoiceResolveSelectionOptions={maxBatches:8};await largeChoice.resolveSelection(resolveOptions);
createMultiSelect('#bounded-staff',{maxSelectedItems:500});
// @ts-expect-error numeric/null selection cap
createMultiSelect('#invalid-cap',{maxSelectedItems:'500'});
// @ts-expect-error resolution batch count must be number
largeChoice.resolveSelection({maxBatches:'8'});

// Strict typed date-pattern helpers and reusable localized editor/filter presets.
const localizedFormat:import('../dist/index.js').DateFormat='dddd, d MMMM yyyy';
const localizedOptions={culture:'vi-VN',format:localizedFormat,parseFormats:['d/M/yyyy','yyyy-MM-dd','d MMMM yyyy']} satisfies import('../dist/index.js').DateOptions;
const localDate=createDatePicker('#local-date',localizedOptions);
localDate.value('Thứ Ba, 29 tháng 2 2028');
const localizedColumn:import('../dist/index.js').GridColumn<{stamp:Date}>={field:'stamp',type:'datetime',dateEditor:{...localizedOptions,timeFormat:'h:mm:ss tt'},dateFilter:{culture:'fr-FR',format:'d MMMM yyyy',timeFormat:'HH:mm:ss'}};
void localizedColumn;
declare const formatLocalizedHelper:typeof import('../dist/index.js').formatDate;
declare const parseLocalizedHelper:typeof import('../dist/index.js').parseDate;
const formattedLocal:string=formatLocalizedHelper(new Date(),localizedFormat,false,'HH:mm','vi-VN');
const parsedLocal:Date|null=parseLocalizedHelper(formattedLocal,localizedFormat,false,'HH:mm','vi-VN');void parsedLocal;
// @ts-expect-error DateFormat requires yyyy or yy, not an incomplete y token.
const unsupportedYearPattern:import('../dist/index.js').DateFormat='d MMM y';void unsupportedYearPattern;
const shortYearPattern:import('../dist/index.js').DateFormat='d MMM yy';
const shortYearPreset:import('../dist/index.js').GridDateInputOptions={format:'dd/MM/yy',twoDigitYearMax:2099,dateInput:true};
const shortYearParsed:Date|null=parseLocalizedHelper('31/12/99','dd/MM/yy',false,'HH:mm','vi-VN',2099);
void shortYearPattern;void shortYearPreset;void shortYearParsed;
// @ts-expect-error year pivot must be a number
const badYearPivot:import('../dist/index.js').DateOptions={twoDigitYearMax:'2099'};void badYearPivot;

// Alpha.144 native context menu branches compose typed commands without executable HTML.
import type {GridContextMenuOptions,GridContextSubmenu,GridContextTarget,GridContextCustomItem} from '../dist/index.js';
const detailsContext:GridContextCustomItem<Order>={name:'details',text:'Details',action(c){c.row?.name; c.id; c.menuPath?.map(String);}};
const groupBranch:GridContextSubmenu<Order>={name:'order',text:'Order groups',items:['moveGroupPrevious','moveGroupNext',{name:'groupInfo',text:'Info',action(c){const field:import('../dist/index.js').Path<Order>|undefined=c.group?.descriptor.field;c.group?.index;void field;}}]};
const contextOptions:GridContextMenuOptions<Order>={groups:[groupBranch],head:[{name:'sort',text:'Sort',items:['sortAsc','sortDesc']}],body:[{name:'row',text:'Row',items:[detailsContext]}],open(e){if(e.area==='groups'&&e.group?.index===0&&e.menuPath?.length) e.preventDefault();},select(e){const context:GridContextTarget<Order>=e;void context;}};
createGrid<Order>('#nested-context',{dataSource:source,columns:['id','name'],groupable:true,groupPanel:true,contextMenu:contextOptions});
// @ts-expect-error a branch cannot also execute a leaf action
const mixedContext:GridContextSubmenu<Order>={name:'mixed',text:'Mixed',items:['select'],action:()=>{}};
void mixedContext;

// Alpha.145 explicit per-Grid command aliases and shared SVG descriptor.
import type {GridContextNamedItem,GridContextCommandHandler,GridContextItemBase} from '../dist/index.js';
const inspectNamed:GridContextCommandHandler<Order>=function(context){const id:number|string|null=context.id;const ds:DataSource<Order>=this.dataSource;void id;void ds;};
const namedAlias:GridContextNamedItem<Order>={name:'investigate',text:'Investigate',command:'inspect',icon:{name:'search',variant:'duotone'},disabled:context=>context.id===null};
const commonItem:GridContextItemBase<Order>=namedAlias;void commonItem;
const namedContextConfig:GridContextMenuOptions<Order>={commands:{inspect:inspectNamed},copySelectionHeaders:true,body:[namedAlias,{name:'export',text:'Export',items:['exportExcel','exportPDF']},'copySelectionNoHeaders','copySelectionWithHeaders','reorderRow'],select(e){if(e.command==='inspect')e.preventDefault();}};
createGrid<Order>('#named-context',{dataSource:source,columns:['id','name'],contextMenu:namedContextConfig});
// @ts-expect-error alias cannot also supply executable action
const invalidAlias:GridContextNamedItem<Order>={name:'bad',text:'Bad',command:'inspect',action:()=>{}};
// @ts-expect-error must be boolean
const invalidCopyHeaders:GridContextMenuOptions<Order>={copySelectionHeaders:'true'};
void invalidAlias;void invalidCopyHeaders;

// Alpha.146 initial typed selection from a bounded callback or shared paging.
const callbackInitial = {
 index:1,autoBind:true,valuePrimitive:false,
 read:async(term:string,signal:AbortSignal,cascade?:import('../dist/index.js').ChoiceCascadeFilter):Promise<import('../dist/index.js').Choice[]>=>{
  signal.throwIfAborted();void cascade;return [{value:0,label:term},{value:'0',label:term}];
 },
 onDataBound:function(this:import('../dist/index.js').ChoiceWidget<string>,items:readonly import('../dist/index.js').Choice[],event:import('../dist/index.js').ChoiceDataBoundEvent){items[0]?.value;event.total;this.dataItem()?.value;}
} satisfies import('../dist/index.js').ComboBoxOptions;
const callbackInitialCombo=createComboBox('#init-callback',callbackInitial);
const initialized:boolean=await callbackInitialCombo.whenInitialSelection();
const chosenTypedId:number|string|undefined=callbackInitialCombo.dataItem()?.value;
void initialized;void chosenTypedId;
// @ts-expect-error index is numeric, not a textual lookup
const invalidInitial:import('../dist/index.js').ComboBoxOptions={index:'1',items:[]};
void invalidInitial;


// Alpha.147 shared bounded label presentation context for standalone and Grid.
import type {ChoiceOptionLabelContext,ChoiceOptionLabelTemplateContext,ChoiceValueTemplateContext,ChoicePresentationOptions,GridChoiceInputOptions} from '../dist/index.js';
interface PaymentOptionLabel {code:string;details:{text:string;badge:string}}
const emptyModel:PaymentOptionLabel={code:'',details:{text:'Tất cả',badge:'Không giới hạn'}};
const sharedPresentation:ChoicePresentationOptions={
 dataTextField:'details.text',dataValueField:'code',optionLabel:emptyModel,
 optionLabelTemplate:(context:ChoiceOptionLabelTemplateContext)=>{const empty:null=context.value;void empty;return context.label},
 valueTemplate:(item,context:ChoiceValueTemplateContext)=>{const actual:string|number|null=context.value;void actual;const n=document.createElement('strong');n.textContent=item.label;return n}
};
const typedLabelDrop=createDropDownList('#mapped-label',{...sharedPresentation,dataSource:[{code:0,details:{text:'Tiền mặt',badge:'Số'}}],retainRecords:true});
const emptyContext:ChoiceOptionLabelContext|undefined=typedLabelDrop.getOptionLabel();void emptyContext;
const columnPresentation:GridChoiceInputOptions=sharedPresentation;
const typedPresentationColumn:import('../dist/index.js').GridColumn<Order>={field:'status',items:[{value:'Mới',label:'Mới'}],choiceEditor:columnPresentation};void typedPresentationColumn;
const boolPresentationColumn:import('../dist/index.js').GridColumn<{paid:boolean}>={field:'paid',type:'boolean',choiceFilter:{optionLabel:{label:'Tất cả',value:'false'},valueTemplate:'Tất cả'}};void boolPresentationColumn;
// @ts-expect-error Grid presentation cannot inject value or override the editor binding.
const noValueOverride:GridChoiceInputOptions={optionLabel:'Chọn',value:0};void noValueOverride;
// @ts-expect-error template context does not permit numeric raw template.
const badValueTemplate:ChoicePresentationOptions={valueTemplate:42};void badValueTemplate;

// Alpha.148 group headers use whole verified metadata in detached typed callbacks.
import type { GridGroupHeaderContext, GridGroupHeaderTemplate, GridColumn, Path } from '../dist/index.js';
const groupLabel148: GridGroupHeaderTemplate<Order> = (ctx:GridGroupHeaderContext<Order>) => {
 const mode:'group'|'column'=ctx.kind;
 const field:Path<Order>=ctx.columnField;
 return mode+' '+field+': '+String(ctx.value)+' ('+ctx.count+')';
};
const headers148:GridColumn<Order>[]=[
 {field:'status',groupHeaderTemplate:groupLabel148},
 {field:'amount',aggregates:['sum'],groupHeaderColumnTemplate:ctx=>String(ctx.values.sum??'—')}
];
void headers148;
// @ts-expect-error only synchronous literal or detached Node renderer
const badHeader148:GridColumn<Order>={field:'status',groupHeaderTemplate:async()=>''};
void badHeader148;

// Alpha.149: explicit typed-value ComboBox; legacy import keeps string value.
import type {ComboBoxFieldOptions,ComboBoxFieldState,ChoiceValue,ChoiceWidget} from '../dist/index.js';
const fieldOpts:ComboBoxFieldOptions={valueMode:'field',items:[{value:0,label:'Zero'},{value:'',label:'Empty'}],value:0,name:'product',syncValueAndText:false,change:function(e:ChoiceChangeEvent<ChoiceValue|null>){const sender:ChoiceWidget<ChoiceValue|null>=e.sender;const value:ChoiceValue|null=e.value;const text:string|undefined=e.text;void sender;void value;void text}};
const fieldCombo=createComboBox('#field',fieldOpts);
const fieldState:ComboBoxFieldState=fieldCombo.getFieldValueState();
const fieldValue:ChoiceValue|null=fieldCombo.value();
const fieldVerified:boolean=await fieldCombo.setFieldValue('');
const prefetchedField:boolean=await fieldCombo.setVerifiedValue('');
void prefetchedField;
const fieldText:string=fieldCombo.text();
fieldCombo.value(null);fieldCombo.value(0);fieldCombo.value('0');
void fieldState;void fieldValue;void fieldVerified;void fieldText;
// @ts-expect-error typed field mode only accepts finite scalar IDs or null
fieldCombo.value([0]);
// @ts-expect-error legacy ComboBox value() still requires text
bindingCombo.value(0);
// @ts-expect-error numeric initial value requires explicit field mode
createComboBox('#legacy',{value:0});
// @ts-expect-error typed form-name must be a string
createComboBox('#bad',{valueMode:'field',name:7});

// Alpha.152 explicit schema wire alias, typed independent DTO/query.
const aliasModel:DataModel<TypedInvoice>={id:'id',fields:{id:{from:'record_id',type:'number'},amount:{from:'totals.amount',type:'number'}}};
const aliasSchema=new RecordSchema<TypedInvoice>({model:aliasModel});
const aliasData=new DataSource<TypedInvoice>({schema:{model:aliasModel},data:[{id:1,amount:2,paid:false,date:new Date()}]});
const explicitDto:Record<string,unknown>=aliasData.toWireRecord({amount:2});
const explicitQ:import('../dist/index.js').Query<Record<string,unknown>>=aliasData.toWireQuery();
void aliasSchema.toWireRecord({amount:2});void aliasSchema.toWireQuery(aliasData.query);void explicitDto;void explicitQ;
// @ts-expect-error alias path is a string
const badAlias:DataModel<TypedInvoice>={fields:{id:{from:5}}};void badAlias;

// Alpha.153 native column menu view and toolbar command.
const tabbedOptions:import('../dist/index.js').GridColumnMenuOptions={componentType:'tabbed',autoSize:true,clearAllFilters:true,adaptiveMode:'auto',messages:{actions:'Actions',autoSizeAllColumns:'Fit all',clearAllFilters:'Clear'}};
createGrid<Order>('#tabbed-columns',{dataSource:source,columns:['id','name'],toolbar:['columns','refresh'],columnMenu:tabbedOptions});
// @ts-expect-error unsupported arbitrary menu presentation
const invalidMenu:import('../dist/index.js').GridColumnMenuOptions={componentType:'compact'};void invalidMenu;

import type {DateFooterActions} from "../dist/index.js";
const shortcutFooter:DateFooterActions={actions:[{label:"Tomorrow",days:1},{label:"Fixed",date:new Date(2028,1,29)},{label:"Clear",clear:true}]};
createDatePicker("#shortcut",{footer:shortcutFooter});
createDateTimePicker("#shortcut-time",{footer:shortcutFooter});
// @ts-expect-error choose exactly one action
const badShortcut:DateFooterActions={actions:[{label:"Both",days:1,clear:true}]};
void badShortcut;

import type {ChoiceItemTemplate} from "../dist/index.js";
const rawTemplate:ChoiceItemTemplate=(item,context)=>{const original:object|undefined=context.record;void [original,context.sender,context.index,context.kind,context.selected,context.disabled];return item.label};
createDropDownList("#raw",{dataSource:source,retainRecords:true,template:rawTemplate});
createMultiSelect("#rawtags",{dataSource:source,retainRecords:true,itemTemplate:rawTemplate,tagTemplate:rawTemplate});

const rawChoice158:object|undefined=choice80.dataItem(undefined,{record:true});
const rawChoices158:object[]=choice80.dataItems({record:true});
const legacyChoice158:import('../dist/index.js').Choice|undefined=choice80.dataItem(0);
void [rawChoice158,rawChoices158,legacyChoice158];
// @ts-expect-error raw read flag must be true
choice80.dataItems({record:false});

const policy159:import('../dist/index.js').GridOptions<Order>={dataSource:[] as Order[],columns:['id','name'],editable:{mode:'incell',readonly:true,update:false,destroy:false,confirmation:row=>'Xóa '+row.id}};
policy159.editable='inline';
// @ts-expect-error allowed modes are explicit
policy159.editable='unknown';

const composedMotion:import('../dist/index.js').PopupAnimation={open:{duration:200,effects:'fadeIn zoom:in slideIn:down'},close:{effects:'slideOut:left fadeOut',duration:100}};
const forcedMobileOptions:import('../dist/index.js').GridOptions<Order>={dataSource:[],columns:['id'],mobile:'phone',adaptiveMode:'always'};
// @ts-expect-error phase-specific effects
const invalidMotion:import('../dist/index.js').PopupAnimation={open:{effects:'zoom:out'}};
void [composedMotion,forcedMobileOptions,invalidMotion];

const nativeScrolling: import('../dist/index.js').GridScrollableOptions={virtual:'rows'};void nativeScrolling;
// @ts-expect-error column virtualization is not supported
const invalidScroll: import('../dist/index.js').GridScrollableOptions={virtual:'columns'};void invalidScroll;

// Alpha.167: the exact same native handle type from all verified sources.
import type {RecordHandleGroup} from '../dist/index.js';
const liveOrders:RecordHandle<Order>[] = source.data(lookupOptions);
const liveView:RecordHandle<Order>[]|RecordHandleGroup<Order>[] = source.view(lookupOptions);
const byUidModel:RecordHandle<Order>|undefined=source.getByUid('opaque',lookupOptions);
const modelInsert:Promise<RecordHandle<Order>|undefined>=source.insert(0,{id:43,name:'A',amount:12,created:new Date(),status:'Mới'},lookupOptions);
const modelAdd:Promise<RecordHandle<Order>|undefined>=source.add({id:45},lookupOptions);
const gridModel:RecordHandle<Order>|undefined=grid.dataItem(1,lookupOptions);
const selectedModels:RecordHandle<Order>[] = grid.selectedDataItems(lookupOptions);
const selectedSnapshots:Order[] = grid.selectedDataItems();
void [liveOrders,liveView,byUidModel,modelInsert,modelAdd,gridModel,selectedModels,selectedSnapshots];
// @ts-expect-error no false implicit model mode
source.view({model:false});
// @ts-expect-error default data remains detached
const badModelCollection:RecordHandle<Order>[] = source.data();
// Alpha.168: standard locale aliases and explicit combined patterns.
createDatePicker('#short-date',{format:'d',parseFormats:['D'],dateInput:true,culture:'de-DE'});
createDateTimePicker('#combined-date',{format:'G',parseFormats:['g','yyyy-MM-dd HH:mm:ss'],culture:'en-US'});
createDateTimePicker('#locale-clock',{format:'d',timeFormat:'T',culture:'de-DE'});
const standardClock:DateTimeFormat='t';void standardClock;

const verifiedInitialCombo=createComboBox("#verified-initial",{valueMode:"field",value:0,verifyInitialValue:true});
void verifiedInitialCombo.whenInitialSelection();

const positionalDrop=createDropDownList("#position",{indexMode:"dropdown",index:0,optionLabel:"Choose"});
void positionalDrop.select();

const rawBinding:import("../dist/index.js").ChoiceRecordBindingValue=bindingCombo.bindingValue({record:true});
const stopRawBinding=bindingCombo.subscribeBinding(v=>void v,{record:true});void rawBinding;stopRawBinding();

const autoCommittedSuggestion=createAutoComplete("#auto-commit",{suggest:true,suggestMode:"commit"});void autoCommittedSuggestion;

createGrid<Order>('#selection-migration',{dataSource:source,columns:['id','name'],selectable:{mode:'multiple, cell',dragToSelect:false,cellAggregates:['count']}});

createGrid<Order>('#html-rows',{dataSource:source,columns:['id','name'],rowTemplate:{htmlCells:{name:'<strong>#: name #</strong>'}},altRowTemplate:{htmlCells:{name:'<em>#: name #</em>'}},pinnedRowTemplate:{htmlCells:{name:'<mark>#: context.pinned #</mark>'}}});

createGrid<Order>('#message-migration',{dataSource:source,columns:['id'],messages:{groupingHeaderLabel:'Group',expandCollapseColumnHeader:'Details',commands:{select:'Choose'},clearButtons:{clearFiltering:'Clear'},ai:{outputPlaceholder:'No output',error:'Failed'}}});

const access196=source.modelAccess();const model196=access196.get(1);const any196=access196.at(0);const anyExplicit196=source.at(0,{model:true,unidentified:true});model196?.get('name');any196?.get('name');anyExplicit196?.toJSON();

const choice197=createDropDownList('#native-model-choice',{dataSource:source,dataTextField:'name',dataValueField:'id',retainRecords:true});choice197.dataItem(undefined,{model:true})?.get('name');choice197.dataItems({model:true});choice197.getRecordModel(1)?.toJSON();

const rawChoice198=createDropDownList('#raw-choice',{dataSource:[0,'0','Apple']});rawChoice198.dataItem(0,{raw:true});rawChoice198.setDataSource(['New']);rawChoice198.dataItems({raw:true});

const inlineOwnedChoice=createDropDownList("#native-owned",{dataSource:{data:[{id:1,label:"one"}]},dataTextField:"label",dataValueField:"id"});
const ownedChoiceSource:DataSource<any>|undefined=inlineOwnedChoice.dataSource;void ownedChoiceSource;
inlineOwnedChoice.setDataSource({data:[{id:2,label:"two"}]});
inlineOwnedChoice.setDataSource({dataSource:{read:async(q:Query<{id:number;label:string}>,signal:AbortSignal)=>{signal.throwIfAborted();return {data:[],total:0}}}});

// The legacy callback keeps string/AbortSignal contextual typing despite the new native config overload.
inlineOwnedChoice.setDataSource({read:async(term,signal)=>{term.toUpperCase();signal.throwIfAborted();return []}});
inlineOwnedChoice.setDataSource({dataSource:{read:async(q,signal)=>{q.take.toFixed();signal.throwIfAborted();return {data:[],total:0}},pageSize:5}});

import type {PopupOptions,PopupAdjustSize} from "../dist/index.js";
const popupMargins:PopupAdjustSize={width:30,height:40};
const wholePopupOptions:PopupOptions={anchor:"#anchor",viewport:"#panel",appendTo:"#portal",origin:"bottom right",position:"top left",collision:"fit flip",adjustSize:popupMargins,animation:{open:{effects:"fadeIn zoom:in",duration:300},close:false}};
createDropDownList("#native-popup",{popup:wholePopupOptions});
// @ts-expect-error nested animation true is not a valid option
createDropDownList("#invalid-popup",{popup:{animation:true}});

const unfilteredPrefixOptions: import('../src/index.js').DropDownListOptions={filter:'none',unfilteredSearch:'prefix'};
const unfilteredComboOptions: import('../src/index.js').ComboBoxOptions={filter:'none',unfilteredSearch:'prefix'};
void [unfilteredPrefixOptions,unfilteredComboOptions];
const nativePrefixLocator: import('../src/index.js').ChoicePageOptions['locatePrefix']=async(prefix,q,signal)=>({index:prefix?1:null,revision:q.revision??'test'});
void nativePrefixLocator;
const nativeDateFooter211: import('../src/index.js').DateFooterTemplate={templateMode:'html',template:(today,context)=>`<strong>${context.iso}</strong>`};
const nativeGridFooter211: import('../src/index.js').GridDateInputOptions={footer:{htmlTemplate:'<strong>#: iso #</strong>'}};
void [nativeDateFooter211,nativeGridFooter211];
const nativeMonth212: import('../src/index.js').CalendarTemplates={templateMode:'html',content:cell=>`<b>${cell.datesCount}:${cell.value}</b>`,empty:'-',weekNumber:week=>`<small>${week.currentDateIso}</small>`};
const nativeGridMonth212: import('../src/index.js').GridDateInputOptions={month:{templateMode:'html',content:'<b>#: value #</b>'},dates:[new Date()]};
void [nativeMonth212,nativeGridMonth212];

// Alpha.217 direct group presentation and detached scalar callback context.
import type {ChoiceHtmlPresentation,ChoiceGroupTemplate,ChoiceGroupTemplateContext} from "../dist/index.js";
const groupHtml:ChoiceHtmlPresentation={html:"<b>#: data #</b>"};
const directGroup:ChoiceGroupTemplate=(group,context:ChoiceGroupTemplateContext)=>({html:"<i>#: context.label #</i>"});
createDropDownList("#group-template",{items:[{value:1,label:"One",group:0}],groupTemplate:groupHtml,fixedGroupTemplate:directGroup});
// @ts-expect-error unsupported explicit HTML value
const badGroup:ChoiceHtmlPresentation={html:9};void badGroup;

// Alpha.218 direct native raw/primitive item presentation.
import type {ChoiceItemPresentationTemplate,ChoiceRecordPresentation} from "../dist/index.js";
const directItem:ChoiceItemPresentationTemplate={html:"<strong>#: data.label #</strong>"};
const rawItem:ChoiceRecordPresentation={record:true,render(data,ctx){const raw=ctx.data;void raw;return typeof data==="object"?{html:"<b>#: data.name #</b>"}:String(data)}};
createMultiSelect("#item-template",{dataSource:[{id:1,name:"One"}],dataTextField:"name",dataValueField:"id",itemTemplate:rawItem});
createDropDownList("#item-template",{items:[{value:1,label:"One"}],template:directItem});
// @ts-expect-error one raw mode only
const badRawTemplate:ChoiceRecordPresentation={record:true,html:"<b>x</b>",render:()=>"x"};void badRawTemplate;

// Alpha.219 direct native tag summary and mapped label/value presentation.
import type {ChoiceTagSummaryContext,ChoiceTagPresentation,ChoiceDataPresentation} from "../dist/index.js";
const directTag:ChoiceTagPresentation={single:(ctx:ChoiceTagSummaryContext)=>{const ids:readonly (string|number)[]=ctx.values;void ids;return {html:"<b>#: currentTotal # / #: maxTotal #</b>"}},multiple:rawItem};
createMultiSelect("#tag-template",{items:[{value:1,label:"One"}],tagMode:"single",tagTemplate:directTag});
const rawValue:ChoiceDataPresentation<ChoiceValueTemplateContext>={record:true,render(data,ctx){void ctx.data;return String(data)}};
createDropDownList("#label-template",{optionLabel:"None",optionLabelTemplate:{html:"<b>#: data #</b>"},valueTemplate:rawValue});
// @ts-expect-error single summary callback has typed context, not string
const badSingleTag:ChoiceTagPresentation={single:(value:string)=>value};void badSingleTag;

const directVirtual:import('../dist/index.js').ChoiceVirtualConfiguration={range:true,itemHeight:36,maxPages:4};createAutoComplete('#auto',{virtual:directVirtual,paged:{pageSize:20,read:async()=>({items:[],total:0,revision:'r'})}});

const directIndexMapper:import('../dist/index.js').ChoiceVirtualValueMapper=async(value,query,signal)=>({index:null,revision:query.revision!});const autoMapped=createAutoComplete('#auto',{virtual:{valueMapper:directIndexMapper,mapValueTo:'index'},paged:{read:async()=>({items:[],total:0,revision:'r'})},value:'text'});void autoMapped.resolveVirtualValue();

const directItemMapper:import('../dist/index.js').ChoiceVirtualValueMapper=async(value,query)=>({item:{value,label:String(value)},revision:query.revision!});createComboBox('#combo',{valueMode:'field',value:7,virtual:{mapValueTo:'dataItem',valueMapper:directItemMapper},paged:{read:async()=>({items:[],total:0,revision:'r'})}});
// @ts-expect-error invalid native mapper mode
const invalidVirtualMode:import('../dist/index.js').ChoiceVirtualConfiguration={mapValueTo:'row'};void invalidVirtualMode;

const collection226=source.modelAccess();collection226.data();collection226.view();if(any196){collection226.getByUid(any196.uid);collection226.indexOf(any196);}

void collection226.add({name:'New'}).then(model=>{if(model)void collection226.remove(model)});void collection226.insert(0,{name:'New'});

void collection226.retryCreate().then(model=>model?.get('name'));

const structural229:GridOptions<Order>['rowTemplate']='<tr><td>#: name #</td></tr>';const structuralCallback229:GridOptions<Order>['altRowTemplate']=ctx=>'<tr data-uid="'+ctx.uid+'"><td>#: name #</td></tr>';void structural229;void structuralCallback229;

const pinned231:GridOptions<Order>['pinnedRowTemplate']=({row,dataItem,uid})=>{dataItem.name;uid?.toUpperCase();return row.replace('<tr','<tr style="background-color:#eee"')};void pinned231;

const stackedCells232:GridOptions<Order>={dataSource:source,columns:['id','name','amount'],dataLayoutMode:'stacked',stackedLayoutSettings:{cols:[120,'1fr']},selectable:{mode:'multiple, cell',cellAggregates:['count','sum']},allowCopy:true};void stackedCells232;

// A249 native period formats, explicit anchor and millisecond input.
const anchoredPeriod:import('../dist/index.js').DateOptions={format:'dd ddd',referenceDate:new Date(2028,1,1),dateInput:true};
const compactPeriod:import('../dist/index.js').DateOptions={format:'yyyyMMdd'};
const exactClock:import('../dist/index.js').DateTimeOptions={format:'yyyy-MM-dd HH:mm:ss.fff',timeFormat:'HH:mm:ss',dateInput:true};
const gridAnchor:import('../dist/index.js').GridDateInputOptions={format:'M',referenceDate:new Date(2028,1,1)};
void [anchoredPeriod,compactPeriod,exactClock,gridAnchor];

const exactProjectionMode:import('../dist/index.js').DateTimeFormatMode='projection';
const exactProjection:import('../dist/index.js').DateTimeOptions={format:'yyyy-MM-ddTHH:mm:ss.fffZ',formatMode:exactProjectionMode,dateInput:true};
const clockProjection:import('../dist/index.js').GridDateInputOptions={format:'mm',formatMode:'projection',referenceDate:new Date()};
void exactProjection;void clockProjection;
// @ts-expect-error unknown projection mode is not a supported option
const badProjection:import('../dist/index.js').DateTimeOptions={formatMode:'implicit'};void badProjection;
