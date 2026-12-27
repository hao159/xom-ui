import $ from 'jquery';
import { install, createGrid, createDataSource, createDatePicker, createDropDownList, createMultiSelect, createDateTimePicker, Grid, type GridOptions, type GridRemoteVirtualOptions, type GridVirtualState } from '../src/index.js';
type Person = { id: number; name: string; salary: number; start: Date; active: boolean };
const options: GridOptions<Person> = {
  dataSource: { data:[{id:1,name:'Hảo',salary:1000,start:new Date(),active:true}], schema:{model:{id:'id',fields:{salary:{type:'number',validation:{required:true,min:0}},start:{type:'date'}}}}, pageSize:20},
  pageable:{refresh:true,pageSizes:[10,20,50]},
  columns:[{field:'id',width:80}, {field:'salary',format:'{0:n0}',aggregates:['sum'],template:p=>p.salary.toFixed(0)}],
  editable:'popup', toolbar:['create','save','search','excel','pdf'],
  save(e){ e.model?.set('salary',100); },
  detailTemplate:p=>p.name,
};
async function demo() {
  const runtime = await install($,{culture:'vi-VN'});
  const ds = createDataSource<Person>({data:[]});
  const direct = new runtime.DataSource<Person>({data:[]});
  ds.filter({logic:'and',filters:[{field:'active',operator:'eq',value:true}]});
  ds.sort({field:'salary',dir:'desc'});
  await direct.read();
  $('#grid').xomGrid(options);
  $('#legacy').kendoGrid(options);
  const grid:Grid<Person> = createGrid('#another', options);
  grid.dataSource.add({name:'Hảo',salary:100});
  grid.bind('save', e=>e.model?.set('salary',100));
  grid.reorderColumn(1,'name'); grid.select(grid.items()[0]); grid.autoFitColumn('salary');
  await grid.saveChanges();
  createDatePicker('#d',{format:'dd/MM/yyyy',value:new Date()}).value(new Date());
  createDateTimePicker('#dt',{interval:15,open(e){ if(e.view==='date')e.preventDefault(); }});
  createDropDownList('#dd',{dataSource:[{id:1,name:'Hảo'}],dataTextField:'name',dataValueField:'id',select(e){e.dataItem.name.toUpperCase();}});
  createMultiSelect('#ms',{dataSource:['Áo','Quần'],value:['Áo']}).value(['Quần']);
  $('#d').kendoDatePicker({change(e){e.sender.value();}}).data('kendoDatePicker')?.value();
}
void demo;

// v0.2 read-only remote virtual mode; both legacy jQuery plugin and factory
// accept the same options, with typed diagnostic state and event payload.
const remoteWindow: GridRemoteVirtualOptions = {
  remote:true, rowHeight:36, overscan:5, cachePages:4, maxConcurrent:2,
  maxRows:100_000, requestTimeout:15_000, pageSize:100,
  offsetField:'skip', takeField:'take', totalField:'total', snapshotField:'revision'
};
const remoteOptions:GridOptions<Person> = {
  height:440,
  scrollable:{virtual:remoteWindow},
  dataSource:{
    serverPaging:true, serverSorting:true, serverFiltering:true, pageSize:100,
    transport:{read:{url:'/rows',dataType:'json'},parameterMap(data){return {q:JSON.stringify(data)}}},
    schema:{data:'data',total:'total',model:{id:'id'}}
  },
  pageable:{pageSizes:[20,100,200,'all'],input:true,refresh:true},
  columns:['id','name'], editable:false, sortable:true, filterable:{mode:'row'},
  persistSelection:true, selectable:'multiple,row',
  gridState:{virtualIndex:50000},
  dataBound(e){ const count:number|undefined=e.virtual?.cachedRows; void count; }
};
function remoteTypeAcceptance() {
  $('#remote').xomGrid(remoteOptions);
  $('#legacyRemote').kendoGrid(remoteOptions);
  const grid = createGrid<Person>('#remoteFactory',remoteOptions);
  const state:GridVirtualState = grid.virtualState();
  if(state.enabled) {
    const loadedRows:number=state.cachedRows;
    const count:number|null=state.total;
    const rangeEnd:number|null=state.end;
    const lastError:string|null=state.error;
    const jumpAccepted:boolean=grid.scrollToIndex(50000);
    void [loadedRows,count,rangeEnd,lastError,jumpAccepted];
  }
  const restored=grid.getOptions();
  grid.setOptions({...restored,gridState:{...restored.gridState,virtualIndex:200}});
  // @ts-expect-error Invalid remote flag must be true to enable remote virtualization.
  const invalid: GridRemoteVirtualOptions = {remote:false};
  void invalid;
}
void remoteTypeAcceptance;

// Explicit grouped logical-row server protocol. This does not enable native Kendo groupPaging.
async function groupedTypeAcceptance() {
  const grouped = createGrid<Person>('#grouped', {
    height:440,groupable:true,
    dataSource:{serverPaging:true,serverSorting:true,serverFiltering:true,serverGrouping:true,serverAggregates:true,pageSize:100,
      group:{field:'name',aggregates:[{field:'salary',aggregate:'sum'}]},
      aggregate:[{field:'salary',aggregate:'sum'}],
      transport:{read:'/reports'},
      schema:{data:'data',total:'total',groups:'groups',aggregates:'aggregates',model:{id:'id'}}},
    columns:[{field:'name'},{field:'salary',groupFooterTemplate:d=>String(d.sum)}],
    scrollable:{virtual:{remote:true,grouped:true,async groupedRead(q,signal){
      const response=await fetch('/logical-rows',{method:'POST',body:JSON.stringify(q),signal});
      return await response.json();
    }}},
    groupExpand(e){const fields=e.path?.map(x=>x.field);void fields}
  });
  const s=grouped.virtualState();
  if(s.enabled&&s.grouped){const records:number|null=s.recordTotal;const cached:number=s.cachedRecords;void [records,cached];}
  const total=grouped.virtualAggregates()?.salary?.sum;
  void total;
}
void groupedTypeAcceptance;

// Theme APIs: both classic runtime and npm imports use the same typed contract.
async function themeTypeAcceptance() {
  const h = await import('../src/index.js');
  const opts:import('../src/index.js').ThemeOptions = {
    mode:'system',tokens:{accent:'#126c65',radius:10,density:'compact',fontFamily:'Arial, sans-serif'},
    light:{surface:'#ffffff',surfaceAlt:'#f8fafc'},dark:{accent:'#8ae0d2',fontSize:16}
  };
  const installed = await h.install($,{theme:opts});
  const state:import('../src/index.js').ThemeState=installed.setTheme('dark');
  const themeMode:'light'|'dark'|undefined=h.getTheme()?.resolvedMode;
  const currentFont:number=state.tokens.fontSize;
  window.XomUI?.setTheme({mode:'light',tokens:{fontSize:15}});
  // @ts-expect-error Modes outside the three documented choices are invalid.
  h.setTheme('sepia');
  // @ts-expect-error Only declared density values are accepted.
  h.setTheme({tokens:{density:'giant'}});
  // @ts-expect-error Numeric pixel radius, not arbitrary CSS text.
  h.setTheme({tokens:{radius:'12px'}});
  h.resetTheme();
  void [themeMode,currentFont];
}
void themeTypeAcceptance;
const resizingOptions: GridOptions<{id:number;name:string}> = {
  columns: [{field:'name', minResizableWidth:'80px', maxResizableWidth:380}],
  resizable: {columns:true, rows:true, minRowHeight:28, maxRowHeight:150},
  gridState: {columnLayout:'fixed',detailColumnWidth:44,rowHeights:[{id:2,height:56}]},
  rowResize(e) { e.rows?.addClass('preview'); e.newHeight?.toFixed(); }
};
void resizingOptions;

// Appearance preset discovery and customization are typed across all entry points.
async function presetTypeAcceptance() {
  const h=await import('../src/index.js');
  const all:readonly Readonly<import('../src/index.js').ThemePresetInfo>[]=h.getThemePresets();
  const preset:import('../src/index.js').ThemePreset=all[0].id;
  const state=h.setTheme({preset,mode:'system',tokens:{density:'compact'},dark:{accent:'#ccb6ff'}});
  const selected:import('../src/index.js').ThemePreset=state.preset;
  const runtime=await h.install($,{theme:{preset:'shadcn',mode:'light'}});
  const available=runtime.getThemePresets();
  // @ts-expect-error Only documented appearance profiles are accepted.
  h.setTheme({preset:'neon-fake'});
  void [selected,available];
}
void presetTypeAcceptance;
// Closed, typed SVG icon catalog, classic + ESM.
async function iconTypeAcceptance() {
  const h = await import('../src/index.js');
  const runtime = await h.install($, {coreIcons:true});
  const icon:SVGSVGElement = runtime.createIcon('file-excel',{size:20,label:'Export'});
  const candidate:unknown = 'refresh';
  if(h.hasIcon(candidate)) h.createIcon(candidate);
  const names:readonly import('../src/index.js').XomIconName[] = runtime.iconNames;
  const applied:boolean = h.applyCoreIcons();
  const grid:GridOptions<Person> = {toolbar:[{name:'settings',text:'Preferences',icon:'settings',iconOnly:true},{name:'excel',icon:false}],columns:[{field:'name',template:()=>icon}]};
  // @ts-expect-error Only library-owned geometry is accepted.
  h.createIcon('arbitrary-custom-svg');
  void [names,grid,applied];
}
void iconTypeAcceptance;
// Reusable state cards and public picker template helper.
async function emptyStateTypeAcceptance() {
  const h=await import('../src/index.js');
  h.createEmptyState({kind:'empty',icon:'box',action:{label:'Add',onClick(context){context.element.focus();context.kind}}});
  h.renderEmptyState('#state',{kind:'loading',compact:true});
  $('#state').xomEmptyState({kind:'no-permission',description:false});
  const cfg=h.withPickerEmptyState({dataSource:['One','Two'],optionLabel:'Choose'},{states:{'no-results':{title:'Try another'}}});
  $('#native-picker').kendoDropDownList(cfg);
  h.createDropDownList('#picker',{dataSource:[],emptyState:{icon:'shield',title:'Nothing'}});
  h.createGrid('#empty',{dataSource:[],columns:['id'],noRecords:{states:{error:{title:'Load failed',action:{label:'Retry',onClick(){}}}}}});
  const template=h.emptyStateTemplate({kind:'no-results'});
  $('#native-picker').kendoDropDownList({noDataTemplate:template});
  // @ts-expect-error fixed kind allow-list
  h.createEmptyState({kind:'network-maybe'});
}
void emptyStateTypeAcceptance;
