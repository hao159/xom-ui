import {DataSource,createGrid,createDatePicker,createMultiSelect,createAutoComplete,setTheme,type GridOptions,type Query,type ReadResult} from '../dist/index.js';
interface Order{id:number;name:string;amount:number;created:Date;status:string;}
const source=new DataSource<Order>({data:[{id:1,name:'Hi',amount:12,created:new Date(),status:'Mới'}],aggregate:[{field:'amount',aggregate:'sum'}]});
const remote=new DataSource<Order>({read:async(query:Query<Order>,signal:AbortSignal):Promise<ReadResult<Order>>=>{signal.throwIfAborted();return {data:[],total:0}}});
const opts:GridOptions<Order>={dataSource:source,columns:[{field:'name',type:'string'},{field:'created',type:'datetime'}],virtual:{pageSize:100,maxPages:4},filterMode:'both',selectable:'multiple',editable:{validate:row=>row.amount<0?{amount:'invalid'}:null}};const grid=createGrid('#grid',opts);grid.setColumnFilter('amount',{field:'amount',operator:'gte',value:10});grid.resizeColumn('name',160);grid.scrollToIndex(0);source.update(1,{name:'OK'});await remote.read();createDatePicker('#date',{onChange:date=>date?.toISOString()});createMultiSelect('#multi',{items:[{value:1,label:'One'}],onChange:values=>values.map(String)});createAutoComplete('#auto',{read:async(term,signal)=>[{label:term,value:term}]});setTheme('#grid',{preset:'shadcn',mode:'dark',tokens:{'--xv-accent':'#abc'}});
// @ts-expect-error invalid sort direction
source.sort([{field:'id',dir:'up'}]);
// @ts-expect-error invalid widget value
createMultiSelect('#multi',{value:'One'});
