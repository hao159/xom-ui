// Separate audited catalogue for the dependency-free alpha. Never import legacy
// metadata to infer support. Source: the frozen generated declaration files.
import {parseDeclarations,splitMembers,matching} from './declarations.mjs';
const meta=new Map();
function add(scope,lines){
 for(const line of lines.trim().split('\n')){
   const [key,description,defaultValue,example,...remark]=line.split('¦');
   meta.set(scope+'.'+key,{description,defaultValue:defaultValue||undefined,example:example||undefined,remark:remark.join('¦')||undefined});
 }
}
add('DataSourceOptions',`
data¦Mảng local, được sao chép để cô lập nguồn.¦[]¦data: orders
read¦Async provider nhận Query và AbortSignal, trả ReadResult. Dùng remote thay cho data.¦Không có (local)¦read: async (query, signal) => { const r = await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(query),signal}); if(!r.ok) throw Error('Read failed'); return r.json(); }¦Backend cần xác thực, phân quyền, allowlist và tính toán; không tự ORM/SQL.
idField¦Field nhận diện model; hỗ trợ đường dẫn own-property bằng dấu chấm.¦id¦idField:'id'
pageSize¦Số record mỗi trang; clamp 1–10000.¦25¦pageSize:50
sort¦Mảng sort descriptors theo thứ tự ưu tiên.¦[]¦sort:[{field:'amount',dir:'desc'}]
filter¦Filter đơn hoặc cây AND/OR.¦null¦filter:{field:'name',operator:'contains',value:'An'}
group¦Danh sách nhóm nhiều cấp; aggregates của group định nghĩa các phép tính.¦[]¦group:[{field:'city',dir:'asc',aggregates:[{field:'amount',aggregate:'sum'}]}]
aggregate¦Các phép tổng hợp áp dụng trên toàn tập sau lọc.¦[]¦aggregate:[{field:'amount',aggregate:'sum'}]
`);
add('DataSource',`
constructor¦Tạo DataSource local/remote từ config.¦¦const ds = new DataSource({data:orders,pageSize:25,idField:'id'});
remote¦true khi khởi tạo bằng read provider.¦¦console.log(ds.remote);
idField¦Field nhận diện record.¦id¦console.log(ds.idField);
snapshot¦Bản sao data/total/groups/aggregates/query/loading/error; data là page hiện tại.¦¦console.log(ds.snapshot.total);
query¦Bản sao descriptor query hiện tại.¦¦console.log(ds.query);
rows¦Bản sao toàn bộ hàng local; throw khi remote.¦¦if (!ds.remote) console.log(ds.rows);
subscribe¦Đăng ký listener trạng thái, gọi ngay và sau thay đổi. Trả unsubscribe.¦¦const unsub = ds.subscribe(state => console.log(state.loading,state.total));\nunsub();
read¦Tính lại local hoặc gọi remote provider; hủy request cũ, bỏ stale response. Lỗi provider đi vào snapshot.error.¦¦const state=await ds.read(); if(state.error) console.error(state.error);
readQuery¦Independent full descriptors, bounded, validates own-property paths and leaves committed snapshot unchanged.¦¦await ds.readQuery({...ds.query,offset:0,take:20});
readWindow¦Đọc offset/take độc lập, không ghi snapshot. 0-based offset, take 1–10000; hỗ trợ AbortSignal.¦¦const result=await ds.readWindow(100,25,new AbortController().signal);
setQuery¦Gộp descriptors; filter/sort/group/take đổi tự reset offset 0 trừ khi chỉ định offset.¦read=true¦await ds.setQuery({sort:[{field:'amount',dir:'desc'}],offset:0,take:50});¦read:false đổi descriptor không tải, dành cho window consumer. requireVerified:true rejects canceled, stale, failed or unverified online reads; no second read or rollback of source query descriptors.
filter¦Đổi filter và reset page; Promise trả snapshot.¦¦await ds.filter({field:'name',operator:'contains',value:'An'});
sort¦Đổi mảng sort và reset page.¦¦await ds.sort([{field:'amount',dir:'desc'}]);
group¦Đổi group descriptors.¦¦await ds.group([{field:'city',dir:'asc'}]);
aggregate¦Đổi phép tổng hợp.¦¦await ds.aggregate([{field:'amount',aggregate:'sum'}]);
page¦Số trang bắt đầu 1.¦¦await ds.page(2);
pageSize¦Đổi số record/trang.¦¦await ds.pageSize(50);
replace¦Thay tập dữ liệu local và tính lại view. Remote không có API replace.¦¦await ds.replace([{id:1,name:'An',amount:50}]);
id¦Trả string/number ID theo idField, hoặc undefined.¦¦console.log(ds.id(orders[0]));
insert¦Thêm record local với id hợp lệ, không trùng.¦¦await ds.insert({id:3,name:'Chi',amount:100});
update¦Sửa record local theo id; không cho đổi id.¦¦await ds.update(1,{amount:300});
remove¦Remove typed record, live source handle, or stable ID through local batch or configured remote transport.¦¦await ds.remove(ds.at(0));
dispose¦Hủy request/listener và không tái sử dụng instance.¦¦ds.dispose();
`);
add('Query',`
offset¦Vị trí record đầu tiên (zero-based leaf record, không phải logical group slot).¦¦offset:0
take¦Số record yêu cầu.¦¦take:25
sort¦Mảng descriptor sắp xếp.¦¦sort:[{field:'id',dir:'asc'}]
filter¦Filter đơn/composite hoặc null.¦¦filter:null
group¦Mảng descriptor nhóm.¦¦group:[{field:'city',dir:'asc'}]
aggregate¦Mảng phép tổng hợp toàn query.¦¦aggregate:[{field:'amount',aggregate:'sum'}]
`);
add('ReadResult',`
data¦Đoạn record liên tiếp sau filter/sort/group, chính xác min(take,max(0,total-offset)).
total¦Tổng leaf records sau lọc, trước paging.
aggregates¦Kết quả tổng hợp toàn dataset được backend tính, không chỉ page.
groups¦Cây nhóm tương ứng page khi server grouping.
`);
add('DataSnapshot',`
data¦Bản sao hàng của trang hiện tại.
total¦Tổng bản ghi khớp query.
groups¦Cây groups nếu có.
aggregates¦Tổng theo query.
query¦Bản sao descriptor được áp dụng.
loading¦Đang đọc dữ liệu.
error¦Lỗi đọc hoặc null.
`);
add('FilterLeaf',`
field¦Tên field own-property cần lọc.¦¦field:'name'
operator¦Toán tử có trong FilterOperator.¦¦operator:'contains'
value¦Giá trị typed cho phép so sánh; isnull/isempty không cần value.¦¦value:'An'
ignoreCase¦So text không phân biệt hoa thường.¦true¦ignoreCase:true
`);
add('FilterGroup',`
logic¦Kết hợp điều kiện and/or.¦¦logic:'and'
filters¦Các điều kiện hoặc nhóm lồng nhau.¦¦filters:[{field:'amount',operator:'gte',value:100},{field:'name',operator:'contains',value:'An'}]
`);
add('Sort',`field¦Field cần sort.¦¦field:'amount'
dir¦Hướng asc/desc.¦¦dir:'desc'`);
add('Aggregate',`field¦Field cần tổng hợp.¦¦field:'amount'
aggregate¦count, sum, average, min, max.¦¦aggregate:'sum'`);
add('Group',`aggregates¦Phép tổng hợp cho từng nhóm.¦¦aggregates:[{field:'amount',aggregate:'sum'}]`);
add('GroupResult',`
field¦Tên field được nhóm.
value¦Giá trị dùng để nhóm.
count¦Số record thuộc nhóm; với remote ý nghĩa theo contract backend.
aggregates¦Tổng hợp nhóm.
items¦Record hoặc GroupResult con khi hasSubgroups=true.
hasSubgroups¦Phân biệt items là nhóm hay leaf records.
`);
add('WindowStore',`
constructor¦Tạo cache range hữu hạn cho DataSource, callback notify khi trạng thái thay đổi; advanced API dành cho window consumer.¦¦const cache = new WindowStore(ds,()=>console.log('range updated'),{pageSize:100,maxPages:5,maxInFlight:2});
pageSize¦Số rows mỗi page cache.¦100
maxPages¦Số page tối đa giữ lại theo LRU.¦5
total¦Tổng bản ghi từ response đã xác minh.
aggregates¦Aggregates đi kèm range.
error¦Lỗi range hoặc null.
cacheSize¦Số pages cache hiện có.
loading¦Có range request đang chờ.
get¦Lấy row index zero-based nếu đã cache.¦¦console.log(cache.get(10));
reset¦Xóa window/cache, hủy request và tăng epoch.¦¦cache.reset();
request¦Yêu cầu range [start,end) của viewport và hủy range không cần.¦¦cache.request(100,160);
retry¦Thử lại range đang cần sau lỗi.¦¦cache.retry();
dispose¦Hủy window store và request; gọi khi consumer bị destroy.¦¦cache.dispose();
`);
add('GridOptions',`
dataSource¦Bắt buộc: native DataSource instance, plain own DataSourceOptions config hoặc mảng local. Grid owns only created sources; explicit source pageSize wins; deferred read and failed-construction cleanup.¦Bắt buộc¦dataSource:orders
columns¦Bắt buộc: field names hoặc GridColumn; ít nhất một cột hiển thị.¦Bắt buộc¦columns:['id','name','amount']
height¦Chiều cao vùng Grid 160–2400 px.¦480¦height:480
rowHeight¦Chiều cao cố định mỗi row (28–80 px).¦38¦rowHeight:42
virtual¦Fixed-height virtual local/remote. true dùng defaults; object tùy chỉnh window.¦false¦virtual:{pageSize:100,maxPages:5,overscan:12,maxInFlight:2}¦Remote grouping chuyển về paging; không có logical grouped range protocol.
filterMode¦none / row / menu / both; both bật đồng thời có chủ đích.¦menu¦filterMode:'row'
filterable¦Boolean hoặc GridFilterOptions: mode, extra và danh sách operator có kiểu/nhãn, hai điều kiện menu AND/OR. Không trộn mode mâu thuẫn.¦menu / extra:false¦filterable:{mode:'menu',extra:true}
debounceMs¦Độ trễ lọc text; IME-aware.¦300 ms¦filterMode:'row',debounceMs:350
sortable¦Cho phép sort từ UI.¦true¦sortable:false
groupable¦Native object enables panel with direction, text labels, verified conventional footers, showFooter and opt-in stickyHeaders/stickyFooters. Boolean/menu semantics retained.¦true¦groupable:{sort:{dir:'desc'},footer:true,showFooter:true}
resizable¦Cho resize cột; không phải row resizing.¦true¦resizable:true
reorderable¦Cho chuyển vị trí cột qua menu.¦true¦reorderable:true
selectable¦Native boolean or row/cell mode aliases and object mode, aggregates, cell drag opt-out. Legacy single/multiple and cellSelection retain behavior.¦false¦selectable:{mode:'multiple, cell',dragToSelect:false,cellAggregates:['count']}
editable¦Local popup CRUD hoặc GridEditOptions chứa callbacks remote.¦false¦editable:{create:()=>({id:Date.now(),name:'',amount:0})}¦Chưa backend mutation test; remote save/remove do app kiểm soát.
toolbar¦Hiện/ẩn toolbar Add/CSV/refresh.¦true¦toolbar:false
emptyText¦Nhãn zero-result hiện trên Grid.¦Không có dữ liệu¦emptyText:'Chưa có đơn hàng'
onSelectionChange¦Callback với danh sách IDs được chọn.¦¦selectable:'multiple',onSelectionChange:ids=>console.log(ids)
onError¦Callback nhận Error khi tác vụ Grid gặp lỗi.¦¦onError:error=>console.error(error)
`);
add('GridOptions.virtual',`
pageSize¦Số record range page, 10–1000.¦100¦pageSize:100
maxPages¦Số cache page 3–30.¦5¦maxPages:8
overscan¦Số row render bổ sung ngoài viewport.¦12¦overscan:12
maxInFlight¦Số request đồng thời 1–8; provider phải tôn trọng AbortSignal.¦2¦maxInFlight:2
`);
add('GridColumn',`
field¦Field dữ liệu của cột.¦Bắt buộc¦field:'name'
title¦Tên tiêu đề.¦field¦title:'Khách hàng'
width¦Rộng cột px.¦160¦width:220
minWidth¦Rộng tối thiểu (>=48).¦72¦minWidth:100
maxWidth¦Rộng tối đa px.¦1200¦maxWidth:400
hidden¦Ẩn cột; vẫn giữ metadata.¦false¦hidden:true
sortable¦Cho sort cột.¦Theo cấu hình Grid¦sortable:false
filterable¦Cho filter cột.¦Theo cấu hình Grid¦filterable:false
groupable¦Enable/disable UI grouping per leaf; optional per-column direction takes precedence.¦Grid default¦groupable:{sort:{dir:'asc'}}
resizable¦Cho resize cột.¦Theo cấu hình Grid¦resizable:false
editable¦Cho sửa trường; ID hiện hữu không cho đổi.¦Theo editable Grid¦editable:false
required¦Validation bắt buộc khi edit.¦false¦required:true
type¦Kiểu cột string/number/boolean/date/datetime.¦string¦type:'number'
items¦Choice[] làm dropdown editor và gợi ý filter.¦¦items:[{value:'Mới',label:'Mới'}]
suggestions¦Lookup gợi ý async nhận term và AbortSignal.¦¦suggestions:async (term,signal)=>{const r=await fetch('/api/suggestions?term='+encodeURIComponent(term),{signal});if(!r.ok)throw Error('Lookup failed');return r.json();}
format¦Callback định dạng cell, trả string.¦¦format:value=>new Intl.NumberFormat('vi-VN').format(Number(value))
render¦Callback custom, string là textContent, Node do app tin cậy tạo.¦¦render:value=>{const span=document.createElement('span');span.textContent=String(value);return span;}
`);
add('GridEditOptions',`
create¦Tạo model local mới; remote cần callback này để hiện Add.¦¦create:()=>({id:Date.now(),name:'',amount:0})
save¦Callback remote commit (row, previous|null, signal) trước khi đọc lại.¦¦save:async (row,previous,signal)=>{const r=await fetch('/api/orders',{method:previous?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(row),signal});if(!r.ok)throw Error('Save failed');}¦Chưa test backend mutation thật; app chịu trách nhiệm auth và transaction/idempotency.
remove¦Callback remote xóa record trước khi read lại.¦¦remove:async (row,signal)=>{const r=await fetch('/api/orders/'+encodeURIComponent(row.id),{method:'DELETE',signal});if(!r.ok)throw Error('Delete failed');}¦Chưa backend mutation test thật.
validate¦Callback trả lỗi theo field hoặc null/{} nếu hợp lệ.¦¦validate:row=>row.amount<0?{amount:'Số tiền không âm'}:null
`);
add('Grid',`
constructor¦Tạo Grid từ host DOM và options; factory createGrid tương đương.¦¦const grid=new Grid('#orders',{dataSource:orders,columns:['id','name']});
element¦Host HTMLElement.¦¦console.log(grid.element);
dataSource¦DataSource thuộc Grid hoặc truyền vào.¦¦console.log(grid.dataSource.snapshot);
resizeColumn¦Đổi độ rộng cột, clamp min/max. Kéo chuột hoặc phím mũi tên cũng được.¦¦grid.resizeColumn('name',220);
autoFit¦Đo title và ô đang render, không đọc toàn database.¦¦grid.autoFit('name');
reorderColumn¦Đổi vị trí leaf 0-based, kể cả cột ẩn. Hỗ trợ index-first với metadata từ columns và field-first cũ; giữ phân vùng ghim.¦¦grid.reorderColumn(0,grid.columns[1]);
showColumn¦Hiện hoặc ẩn cột, giữ ít nhất một cột.¦visible=true¦grid.showColumn('amount',false);
getColumns¦Trả bản sao metadata leaf theo thứ tự canonical, gồm cột ẩn.¦¦console.log(grid.getColumns());
columns¦Getter metadata leaf detached, gồm cột ẩn; thay đổi bản sao không đổi Grid.¦¦console.log(grid.columns);
setColumnFilter¦Đặt filter UI riêng cột, AND với filter ban đầu của source.¦¦grid.setColumnFilter('name',{field:'name',operator:'contains',value:'An'});
clearFilters¦Xóa filter UI và base filter.¦¦grid.clearFilters();
select¦Get rendered selected native TR/TD array, or replace via exact owned DOM element/array. No selectors/jQuery or implicit off-window lookup.¦¦grid.select(grid.items().slice(0,2));
getSelection¦Đọc mảng IDs đã chọn.¦¦console.log(grid.getSelection());
clearSelection¦Xóa lựa chọn.¦¦grid.clearSelection();
virtualState¦State debug: active/total/cachedPages/loading/error/rowHeight. Local grouped total tính cả group header.¦¦console.log(grid.virtualState());
scrollToIndex¦Chỉ virtual; cuộn tới row index 0-based, clamp khi total sẵn.¦¦grid.scrollToIndex(500);
scrollToItem¦Scroll internal viewport to typed stable record ID; optional bounded remote index resolver receives detached query, logical expansion/revision and AbortSignal. Resolves boolean after matching real owned record. No automatic page change or group expansion.¦¦await grid.scrollToItem(50000, async ({id,query,signal}) => { const result = await fetch('/api/orders/index',{method:'POST',body:JSON.stringify({id,query,grouped:false}),headers:{'Content-Type':'application/json'},signal}); if (!result.ok) throw Error('Index lookup failed'); return (await result.json()).index; });
refresh¦Read lại source/page, reset remote cache.¦¦await grid.refresh();
exportCsv¦Return native CSV using configured format and scope; remote page/window or explicit bounded verified all.¦legacy page, BOM true¦const csv=await grid.exportCsv({scope:'all'});¦Remote all requires remoteAllLimit and settled nonvirtual record source.
destroy¦Gỡ event, popup, subscription, observer và source tự tạo. External DataSource tự dispose.¦¦grid.destroy();
`);
add('DateOptions',`
value¦Initial Date/null, detached. DatePicker local civil date; DateTimePicker preserves exact epoch millisecond including hidden precision and DST fold through no-op input.¦null¦value:new Date(2028,1,15,10,30,45,789)
min¦Giới hạn ngày/thời điểm dưới.¦Không ràng buộc dưới nếu không đặt¦min:new Date(2026,0,1)
max¦Giới hạn ngày/thời điểm trên.¦Không ràng buộc trên nếu không đặt¦max:new Date(2026,11,31)
format¦Strict native Gregorian full/period date patterns, d/D, m/M, y/Y locale aliases, compact and quoted/escaped literals, all applicable date tokens. Omitted year/month needs committed value or referenceDate; ambiguous new text rejects. DateTime supports local s, UTC u/ISO T/Z, zzz, fractional f/ff/fff and explicit projection mode; exact Date and strict anchors.¦dd/MM/yyyy¦format:'dddd, d MMMM yyyy'
placeholder¦Gợi ý nhập khi trống.¦Theo control¦placeholder:'dd/MM/yyyy'
label¦Nhãn accessible cho input.¦¦label:'Ngày đặt'
disabled¦Vô hiệu hóa control.¦false¦disabled:true
onChange¦Committed Date/null change; legacy detached first value, frozen event with sender, previous/value Date snapshots and source. Programmatic default silent.¦¦onChange:function(value,e){console.log(this===e.sender,e.previous,e.value,e.source)}
allowEmpty¦Cho phép xóa ngày.¦true¦allowEmpty:false
`);
add('DatePicker',`
constructor¦Constructor dùng host DOM/options; ưu tiên createDatePicker hoặc createDateTimePicker.¦¦const widget=new DatePicker('#picker',{format:'dd/MM/yyyy'});
element¦Host HTMLElement.
input¦Input HTML thực.
value¦Getter Date clone/null; setter Date, strict configured format string or null, silent default; invalid value preserves previous.¦¦widget.value(new Date(2026,11,27));
setValue¦Đặt ngày hợp lệ; emit=false không gọi callback.¦emit=false¦widget.setValue(new Date(2026,11,27),true);
valid¦Giá trị input hiện tại có hợp lệ không; kiểm tra trước submit.¦¦if(!widget.valid()) throw Error('Ngày sai');
open¦Mở calendar DOM custom.¦¦widget.open();
close¦Đóng calendar.¦¦widget.close();
enable¦Bật/tắt.¦true¦widget.enable(false);
destroy¦Hủy calendar, event và control.¦¦widget.destroy();
`);
add('DateTimePicker',`constructor¦Tạo DateTimePicker; ngày + giờ/phút local.¦¦const widget=new DateTimePicker('#picker',{value:new Date(2026,11,27,14,30)});`);
add('ChoiceOptions',`
items¦Mảng Choice local gồm value/label/disabled.¦[]¦items:[{value:1,label:'An'},{value:2,label:'Bình'}]
read¦Lookup remote term + signal; kết quả stale bị bỏ.¦Không có¦read:async (term,signal)=>{const r=await fetch('/api/lookup?q='+encodeURIComponent(term),{signal});if(!r.ok)throw Error('Lookup failed');return r.json();}
label¦Nhãn accessible.¦¦label:'Khách hàng'
placeholder¦Nội dung gợi ý.¦¦placeholder:'Tìm tên'
debounceMs¦MS chờ khi nhập trước remote/local search.¦300¦debounceMs:250
minLength¦Số ký tự tối thiểu để tìm.¦0¦minLength:2
disabled¦Tắt tương tác control.¦false¦disabled:true
`);
add('DropDownListOptions',`
value¦ID kiểu string/number hoặc null. Không cho nhập text tự do.¦null¦value:1
onChange¦Callback với ChoiceValue|null.¦¦onChange:id=>console.log(id)
`);
add('MultiSelectOptions',`
value¦Mảng ID string/number.¦[]¦value:[1]
onChange¦Callback nhận bản sao mảng đã chọn.¦¦onChange:ids=>console.log(ids)
maxSelected¦Số tag tối đa được chọn.¦Không giới hạn nếu không đặt¦maxSelected:2
`);
add('TextChoiceOptions',`
value¦Text tự do hoặc nhãn mặc định; ComboBox opt-in field mode nhận ID typed độc lập, không đổi AutoComplete.¦Chuỗi rỗng¦value:'An'
onChange¦Callback chuỗi text.¦¦onChange:text=>console.log(text)
`);
add('Choice',`
value¦Giá trị string/number để selector sử dụng.¦Bắt buộc¦value:1
label¦Text hiển thị an toàn, không HTML.¦Bắt buộc¦label:'An'
disabled¦Vô hiệu hóa mục.¦false¦disabled:true
`);
add('ChoiceWidget',`
constructor¦Constructor generic ChoiceWidget; ưu tiên factory từng control để đúng kiểu và initial value.¦¦// Ưu tiên const widget = createDropDownList('#picker',{items:[]});
element¦Host HTMLElement.
input¦HTMLInputElement của control.
value¦Native typed getter/setter, MultiSelect clone; silent typed setter. ComboBox default remains text; opt-in valueMode:'field' separates typed ID from label. Use setVerifiedValue for explicit bounded prefetch/filter reset or setFieldValue for resolver-only ID.¦¦widget.value(widget.value());
setValue¦Đặt giá trị theo kiểu của control. Mặc định không emit onChange.¦emit=false¦widget.setValue(1,true);
open¦Mở popup tìm và chọn.¦¦widget.open();
close¦Đóng popup.¦¦widget.close();
setItems¦Thay danh sách Choice local.¦¦widget.setItems([{value:1,label:'An'},{value:2,label:'Bình'}]);
enable¦Bật/tắt control.¦true¦widget.enable(false);
destroy¦Hủy popup, listeners, request lookup.¦¦widget.destroy();
`);
add('ThemeOptions',`
preset¦Một trong tám palette và aliases.¦xom/default¦preset:'shadcn'
mode¦Chế độ light/dark. Chưa có system auto.¦light¦mode:'dark'
density¦compact hoặc normal.¦normal¦density:'compact'
tokens¦Bản đồ CSS custom properties --xv-* cho host. App phải kiểm tra contrast.¦{}¦tokens:{'--xv-accent':'#0f766e','--xv-radius':'10px'}
`);
add('Functions',`
snapshotDataSourceOptions¦Validate and copy plain own native source options or dense array without invoking option accessors; preserve explicit callback/data identity.¦¦snapshotDataSourceOptions({data:[{id:1}]});
createDataSource¦Tạo DataSource typed đồng bộ; gọi read()/subscribe cho dữ liệu.¦¦const ds=createDataSource({data:orders,pageSize:25});
createGrid¦Tạo Grid đồng bộ trên host DOM. Không có install, không jQuery.¦¦const grid=createGrid('#orders',{dataSource:orders,columns:['id','name']});
createDatePicker¦Factory ngày local strict nhập tay.¦¦const widget=createDatePicker('#picker',{format:'dd/MM/yyyy'});
createDateTimePicker¦Factory ngày giờ local đến phút.¦¦const widget=createDateTimePicker('#picker',{value:new Date(2026,11,27,14,30)});
createDropDownList¦Factory chọn 1 ID.¦¦const widget=createDropDownList('#picker',{items:[{value:1,label:'An'}],value:1});
createMultiSelect¦Factory chọn nhiều IDs.¦¦const widget=createMultiSelect('#picker',{items:[{value:1,label:'An'}],value:[1]});
createAutoComplete¦Factory gợi ý text, chọn nhãn hoặc nhập tự do.¦¦const widget=createAutoComplete('#picker',{items:[{value:1,label:'An'}],debounceMs:250});
createComboBox¦Factory nhập text nhãn mặc định, hoặc opt-in valueMode:'field' chọn typed ID và nhãn độc lập.¦¦const widget=createComboBox('#picker',{items:[{value:1,label:'An'}],value:'An'});
getField¦Đọc own-property theo đường dẫn, chặn prototype traversal.¦¦console.log(getField({order:{amount:300}},'order.amount'));
compare¦So sánh primitive/Date để sort local.¦¦console.log(compare(2,5));
matches¦Kiểm tra một row có khớp filter không.¦¦console.log(matches({name:'An'},{field:'name',operator:'contains',value:'an'}));
summarize¦Tính aggregates trên tập rows đã đưa vào.¦¦console.log(summarize(orders,[{field:'amount',aggregate:'sum'}]));
makeGroups¦Tạo cây groups từ rows và group descriptors.¦¦console.log(makeGroups(orders,[{field:'city',dir:'asc'}]));
validateIndependentQuery¦Validate bounded safe independent descriptors before provider request.¦¦validateIndependentQuery(ds.query);
queryLocal¦Thực thi đầy đủ query local; aggregates/group trên tập đã lọc, data được phân trang.¦¦console.log(queryLocal(orders,{offset:0,take:20,sort:[],filter:null,group:[],aggregate:[]}));
toCsv¦Helper đồng bộ CSV không cần DOM; chỉ cột hiển thị, encode/escape và sanitize formula mặc định.¦delimiter:',', sanitizeFormulas:true¦const csv=toCsv(orders,['id','name','amount'],{delimiter:';'});
formatDate¦Format Date theo 6 pattern hỗ trợ. withTime=true thêm giờ/phút local.¦withTime=false¦console.log(formatDate(new Date(2026,11,27),'dd/MM/yyyy'));
parseDate¦Parse strict ngày local, optional sixth twoDigitYearMax (default 2029); null with invalid date/clock/DST gap. No current-year hint for public helper.¦withTime=false¦console.log(parseDate('27/12/2026','dd/MM/yyyy'));
setTheme¦Áp preset/mode/density/CSS tokens theo DOM host, không đổi toàn document nếu host giới hạn.¦¦setTheme('#app',{preset:'shadcn',mode:'dark',density:'compact',tokens:{'--xv-radius':'10px'}});
`);
const names=['DataSource','Grid','DatePicker','DateTimePicker','DropDownList','MultiSelect','AutoComplete','ComboBox','Theme'];
const specs=[
 {id:'datasource',name:'DataSource',family:'Dữ liệu',summary:'Query source typed, local/remote callbacks, snapshot, subscriptions, native range cache.',option:['DataSourceOptions'],classes:['DataSource'],types:['Query','ReadResult','DataSnapshot','FilterLeaf','FilterGroup','Sort','Aggregate','Group','GroupResult','Filter','FilterOperator','AggregateValues','Path','Primitive','RowId','WindowStore'],funcs:['createDataSource','snapshotDataSourceOptions','getField','compare','matches','summarize','makeGroups','queryLocal','validateIndependentQuery'],init:"const ds=createDataSource({data:orders,idField:'id',pageSize:25});\nawait ds.read();"},
 {id:'grid',name:'Grid',family:'Dữ liệu',summary:'Grid DOM TypeScript độc lập: filter row/menu, server paging, local/flat virtual, popup CRUD và CSV; không có row resize/XLSX/PDF.',option:['GridOptions'],classes:['Grid'],types:['GridColumn','GridEditOptions','ColumnType'],funcs:['createGrid','toCsv'],init:"const grid=createGrid('#orders',{dataSource:orders,columns:['id','name','amount'],filterMode:'row',debounceMs:300});"},
 ...names.slice(2,8).map(name=>{const date=name.includes('Date');return {id:name.toLowerCase(),name,family:'Biểu mẫu',summary:date?(name==='DatePicker'?'Calendar Gregorian local, nhập tay strict, grammar ngày theo ngôn ngữ.':'Calendar ngày giờ local, exact timestamp; UTC/offset and strict primary projections in input.'):(name==='MultiSelect'?'Chọn nhiều IDs, chips và lookup.':name==='DropDownList'?'Chọn một ID có tìm kiếm.':'Nhập text/gợi ý label, không phải selector ID.'),option:date?['DateOptions']:['ChoiceOptions',name==='DropDownList'?'DropDownListOptions':name==='MultiSelect'?'MultiSelectOptions':'TextChoiceOptions'],classes:date?(name==='DatePicker'?['DatePicker']:['DateTimePicker','DatePicker']):['ChoiceWidget'],types:date?['DateFormat','DateTimeOptions']:['Choice','ChoiceValue','ChoiceMode'],funcs:date?['create'+name,'formatDate','parseDate']:['create'+name],init:date?`const widget=create${name}('#picker',{format:'dd/MM/yyyy'});`:`const widget=create${name}('#picker',{items:[{value:1,label:'An'},{value:2,label:'Bình'}],debounceMs:250});`}}),
 {id:'theme',name:'Theme & tokens',family:'Giao diện',summary:'8 palette sáng/tối theo host, CSS token --xv-* và density. Chưa auto system mode / get/resetTheme.',option:['ThemeOptions'],classes:[],types:['Theme','Host'],funcs:['setTheme'],init:"setTheme('#app',{preset:'shadcn',mode:'light',density:'compact'});"}
];
const typeDesc={
 Query:'Descriptor gửi cho native DataSource. offset/take đếm leaf records.',
 ReadResult:'Response của native callback read; phải trả data đúng range và total.',
 DataSnapshot:'Snapshot immutable từ source; thay đổi bản sao không ghi dữ liệu.',
 GroupResult:'Group tree trên toàn local query hoặc group metadata trang remote.',
 Filter:'Union leaf hoặc composite AND/OR.',
 FilterOperator:'Toán tử hỗ trợ; không nhận custom code hoặc biểu thức SQL.',
 Primitive:'Giá trị native typed, Date dùng timestamp.',
 Path:'Field key hoặc string path an toàn.',
 RowId:'ID string hoặc number duy nhất cho record.',
 AggregateValues:'Bản đồ field → aggregate → giá trị.',
 GridColumn:'Cấu hình một cột Grid native, không phải GridColumn của legacy.',
 GridEditOptions:'Popup CRUD callbacks; backend remote mutation chưa kiểm thử.',
 ColumnType:'Kiểu editor/filter cột.',
 DateFormat:'Sáu mẫu số cũ và grammar Gregorian d/dd, M/MM/MMM/MMMM, yyyy hoặc yy, tùy chọn ddd/dddd và literal. Strict runtime; mask 12 numeric variants.',
 DateTimeOptions:'Alias DateOptions. Với DateTimePicker, format kèm giờ/phút.',
 Choice:'Mục list dùng label text và value ID.',
 ChoiceValue:'ID string hoặc number.',
 ChoiceMode:'Chế độ constructor ChoiceWidget; ưu tiên factory.',
 Theme:'Tên palette/aliases; tám palette độc lập, không phải mọi alias là theme khác.',
 Host:'HTMLElement hoặc selector CSS; host phải tồn tại.',
 WindowStore:'Cache remote virtual có epoch/AbortSignal và LRU hữu hạn.'
};
const resultScopes=new Set(['Query','ReadResult','DataSnapshot','GroupResult','WindowStore']);
function normalize(text){
 return text.replace(/^export declare /gm,'export ').replace(/^\s+private [^\n]*;\s*$/gm,'').replace(/^\s+get (\w+)\(\): ([^\n]+);$/gm,'    readonly $1: $2;');
}
function optionEx(c,scope,fragment,name){
 if(!fragment)return undefined;
 if(c.id==='grid'){
  if(scope==='GridOptions')return `createGrid('#orders',{\n  ${name==='dataSource'?'':'dataSource:orders,\\n  '}${name==='columns'?'':"columns:['id','name','amount'],\\n  "}${fragment}\n});`;
  if(scope==='GridVirtualOptions'&&name==='groupedRead')return `// Một phần cấu hình Grid remote; ds là DataSource có group descriptors.\ncreateGrid('#orders',{dataSource:ds,columns:['id','name','amount'],virtual:{${fragment}}});`;
  if(scope==='GridOptions.virtual'||scope==='GridVirtualOptions')return `createGrid('#orders',{dataSource:orders,columns:['id','name'],virtual:{${fragment}}});`;
  if(scope==='GridColumn'&&name==='numericFilter')return `createGrid('#orders',{dataSource:orders,columns:[{field:'amount',type:'number',${fragment}}],filterable:{mode:'both'}});`;
  if(scope==='GridColumn')return `createGrid('#orders',{dataSource:orders,columns:[{ ${name==='field'?'':"field:'name', "}${fragment} }]});`;
  if(scope==='GridResizeOptions')return `createGrid('#orders',{dataSource:orders,columns:['id','name'],resizable:{${fragment}}});`;
  if(scope==='GridEditOptions')return name==='save'||name==='remove'?`// Một phần Grid remote; gắn vào editable của Grid có remote DataSource.\nconst options={editable:{${fragment}}};`:`createGrid('#orders',{dataSource:orders,columns:['id','name','amount'],editable:{${fragment}}});`;
 }
 if(scope==='ChoiceResolveSelectionOptions')return `await widget.resolveSelection({${fragment}});`;
 if(c.id==='datasource')return scope==='DataSourceOptions'?`createDataSource({${fragment}});`:`// Descriptor dùng trong Query / DataSourceOptions\nconst descriptor={${fragment}};`;
 if(['InputAdornment','NumericAdornment','ChoiceAdornment'].includes(scope))return `create${c.name}('#picker',{${c.id==='numerictextbox'?'value:12,':"items:[{value:1,label:'An'}],"}prefixOptions:{${fragment}}});`;
 if(c.id==='numerictextbox'&&scope==='NumericDisplayOptions')return `const formatNumber=createNumericFormatter({${fragment}}); console.log(formatNumber(1234.567));`;
 if(c.id==='numerictextbox')return `createNumericTextBox('#picker',{${fragment}});`;
 if(scope==='ChoiceVirtualOptions')return `create${c.name}('#picker',{items:[{value:1,label:'An'},{value:2,label:'Bình'}],virtual:{${fragment}}});`;
 if(c.id==='theme')return `setTheme('#app',{${fragment}});`;
 if(scope==='Choice')return `const item={${fragment}};`;
 return `create${c.name}('#picker',{${c.name.includes('Date')||name==='items'?'':"items:[{value:1,label:'An'},{value:2,label:'Bình'}],"}${fragment}});`;
}
export function nativeCatalog(files,version='0.3.0-alpha.162'){
 const nativeDeclarations=files.map(normalize).join('\n');
 const {declarations,functions}=parseDeclarations(nativeDeclarations);
 const comboOverloads=[...nativeDeclarations.matchAll(/^export function createComboBox[^;]+;/gm)].map(match=>match[0].slice(0,-1));
 if(comboOverloads.length!==2)throw Error('Expected both native ComboBox overloads');
 functions.get('createComboBox').signature=comboOverloads.join('\n');
 const components=[];
 for(const c of specs){
  const seen=new Map(),members=[];
  function member(source,m,category,key=m.name){
   if(m.name.startsWith('private'))return;
   if(source==='ChoiceWidget'&&['getFieldValueState','setFieldValue'].includes(m.name)&&c.id!=='combobox')return;
   if(source==='ChoiceWidget'&&['setVerifiedValue','setText'].includes(m.name)&&!['combobox','dropdownlist'].includes(c.id))return;
   if(source==='ChoiceOptions'&&m.name==='suggestMode'&&!['combobox','autocomplete'].includes(c.id))return;
   const url=`native-alpha/${c.id}/${category}/${key}.html`;
   if(seen.has(url)){const prev=seen.get(url);if(!prev.signature.includes(m.signature))prev.signature+='\n'+m.signature;return}
   const common=source==='InputAppearanceOptions'||source==='InputFieldOptions';
   const contextual=common?c.option.filter(x=>x!==source&&x!=='InputAppearanceOptions'&&x!=='InputFieldOptions').map(x=>meta.get(x+'.'+m.name)).find(Boolean):undefined;
   const info=contextual||meta.get(source+'.'+m.name)||{},fallback=typeDesc[source];
   let example=info.example;
   if(category==='options'||category==='configuration'&&!resultScopes.has(source)){
    example=optionEx(c,source,example,m.name);
   }else if(category==='events'){
    example=optionEx(c,source,info.example,m.name);
   }
   if(!example&&source==='GroupedWindowStore')example='console.log(groupedWindow.'+m.name+');';
   if(!example&&category==='properties')example=`console.log(${c.id==='datasource'?'ds':c.id==='grid'?'grid':'widget'}.${m.name});`;
   if(source==='ChoiceWidget'&&m.name==='setValue'){
    const value=c.name==='MultiSelect'?'[1]':c.name==='DropDownList'?'1':"'An'";
    example=`widget.setValue(${value},true);`;
   }
   if(source==='DatePicker'&&m.name==='constructor'&&c.name==='DateTimePicker')return;
   if(example)example=example.replaceAll('\\n','\n');
   const entry={url,category,key,name:m.name,source,title:key,component:c.id,componentName:c.name,signature:m.signature,description:info.description||m.comment||fallback||`Thành viên công khai của ${source}. Xem chữ ký và ví dụ tổng thể của component.`,defaultValue:info.defaultValue,example,remark:info.remark,status:'Native preview · v'+version,optional:m.optional};
   members.push(entry);seen.set(url,entry);
   // Inline public configuration (e.g. virtual cache settings), no private
   // constructor internals or callback arguments modeled as options.
   const colon=m.signature.indexOf(':'),i=m.signature.indexOf('{',colon);
   if(category==='options'&&m.kind==='options'&&i>=0&&!m.signature.slice(colon,i).includes('(')){
    const j=matching(m.signature,i);
    if(j>i)for(const n of splitMembers(m.signature.slice(i+1,j)))member(source+'.'+m.name,n,category,key+'.'+n.name);
   }
  }
  function type(name,category){
   const decl=declarations.get(name);if(!decl)throw Error('Missing native declaration '+name);
   if(category==='configuration'){
    const url=`native-alpha/${c.id}/types/${name}.html`;
    if(seen.has(url))throw Error('Duplicate native type route '+url);
    const entry={url,name,title:name,key:name,source:name,category:'types',signature:decl.signature,description:typeDesc[name]||`Kiểu công khai ${name} của native alpha.`,status:'Native preview · v'+version,optional:false,component:c.id,componentName:c.name};
    members.push(entry);seen.set(url,entry);
   }
   for(const m of decl.members){
    const cat=category==='methods'?(m.kind==='methods'?'methods':'properties'):category==='options'?(m.name.startsWith('on')||name==='GridOptions'&&['excelExport','pdfExport'].includes(m.name)||m.name==='change'&&['DropDownListOptions','ComboBoxOptions','ComboBoxFieldOptions'].includes(name)?'events':'options'):name.endsWith('WindowStore')?(m.kind==='methods'?'methods':'properties'):'configuration';
    member(name,m,cat,category==='configuration'?name+'.'+m.name:m.name);
   }
  }
  for(const t of c.option)type(t,'options');
  for(const t of c.classes)type(t,'methods');
  for(const t of c.types)type(t,'configuration');
  for(const f of c.funcs){const decl=functions.get(f);if(!decl)throw Error('Missing native export '+f);member('Functions',decl,'functions')}
  for(const m of members)if(m.category==='types')m.related=members.filter(n=>n!==m&&n.source===m.name).map(n=>n.url);
  components.push({...c,members,docs:['native-api','native-remote','native-feature-matrix','native-kendo-audit','native-remote-batch',...(c.id==='grid'?['native-reports','native-grid-group-totals','native-date-localized']:[]),...(['datepicker','datetimepicker'].includes(c.id)?['native-date-localized']:[]),...(['Biểu mẫu','Giao diện'].includes(c.family)?['native-widgets']:[])],demoPath:'native-preview/index.html'});
 }
 return {edition:'native-alpha',version,label:'Vanilla · '+version,notice:'Preview TypeScript không jQuery/Kendo, API khác v0.5.0. Remote flat/grouped virtual, popup/inline/incell CRUD, column pin, row resize thường, date/numeric/choice controls và CSV, Reports độc lập. Chưa full Kendo API parity, grouped list paging từ server chỉ hỗ trợ giao thức read-only riêng, tree-grid, remote virtual batch editing hay spreadsheet fill/copy; production, Safari, thiết bị thật và accessibility audit chưa chạy. Fixture HTTP và browser tests là môi trường kiểm thử, không phải backend production.',components};
}
// Phase 2 draft metadata: assembled from current declarations/source, to be
// revalidated against final integrated build, docs, and browser evidence.
specs.find(x=>x.id==='grid').summary='Grid DOM TypeScript độc lập: filter row/menu, server paging, flat/grouped virtual, popup CRUD async, CSV, custom toolbar. Reports XLSX/PDF là module riêng.';
specs.find(x=>x.id==='grid').types.push('GridScrollableOptions','GridVirtualOptions','MutationContext','GroupedReadRequest','GroupedReadResult','GroupedEntry','GroupedRead','GroupPath','GroupScalar','GroupedWindowOptions','GroupedWindowStore');
specs.find(x=>x.id==='grid').funcs.push('groupScalar','groupPathKey');
resultScopes.add('MutationContext');resultScopes.add('GroupedReadRequest');resultScopes.add('GroupedReadResult');resultScopes.add('GroupedEntry');resultScopes.add('GroupedWindowStore');
Object.assign(typeDesc,{
 GridVirtualOptions:'Tùy chọn flat/grouped remote hoặc local virtual. groupedRead là hợp đồng logical row riêng; vắng groupedRead thì nhóm remote fallback paging.',
 MutationContext:'Context do Grid tạo cho thao tác create/update/delete, gồm requestId để backend kiểm soát idempotency.',
 GroupedReadRequest:'Kế thừa Query; offset/take đếm logical slots gồm group header, record, footer. expandedGroups xác định paths.',
 GroupedReadResult:'Echo metadata và revision; rows phải đúng logical range, total và recordTotal khác nhau.',
 GroupedEntry:'Union group/footer (path,count,aggregates) hoặc record (path,data).',
 GroupedRead:'Callback async nhận GroupedReadRequest và AbortSignal, trả GroupedReadResult.',
 GroupPath:'Mảng cặp field/value theo thứ tự descriptor grouping.',
 GroupScalar:'string/number/boolean/null; Date được groupScalar convert ISO.',
 GroupedWindowOptions:'Các kiểm soát cache/timeout/expansion cho logical-row protocol.',
 GroupedWindowStore:'Cache logical window hữu hạn, kiểm tra echo/revision/aggregate/paths qua ranges.',
});
add('GridOptions',`
virtual¦Fixed-height local/flat remote; grouped remote khi có groupedRead.¦false¦virtual:{pageSize:100,maxPages:5,overscan:12,maxInFlight:2}¦Nếu nhóm remote mà không có groupedRead sẽ fallback paging. GroupedRead là contract độc lập.
editable¦Popup CRUD local/remote callback; MutationContext gắn requestId/kind.¦false¦editable:{create:()=>({id:Date.now(),name:'',amount:0})}¦Backend chịu trách nhiệm auth/validation/idempotency; không tự cung cấp DB transaction.
`);
add('GridVirtualOptions',`
pageSize¦Số logical rows/cache page (10–1000).¦100¦pageSize:100
maxPages¦Số cache pages (3–30).¦5¦maxPages:5
overscan¦Số rows render thêm ngoài viewport.¦12¦overscan:12
maxInFlight¦Số read cùng lúc (1–8); provider tôn trọng AbortSignal.¦2¦maxInFlight:2
groupedRead¦Callback logical range, request/response phải echo offset/take/requestId/revision, path và aggregates đúng.¦Không có¦groupedRead:async (q,signal)=>{const r=await fetch('/api/orders/grouped',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(q),signal});if(!r.ok)throw Error('Grouped read failed');return r.json();}¦Chỉ dùng với remote source có group descriptors; không tương thích wire Kendo groupPaging.
maxExpandedGroups¦Tối đa paths group mở (1–1024).¦256¦maxExpandedGroups:256
includeFooters¦Yêu cầu logical stream gồm footer rows cho group mở.¦true¦includeFooters:true
requestTimeout¦Timeout grouped range (1000–60000ms).¦15000¦requestTimeout:12000
maxRows¦Giới hạn logical rows (1–600000), còn giới hạn chiều cao viewport.¦500000¦maxRows:200000
`);
add('Grid',`
addToolbarAction¦Đăng ký action toolbar custom; trả function detach.¦¦const detach=grid.addToolbarAction('Xuất báo cáo',()=>console.log('Export'));\ndetach();
virtualState¦Chẩn đoán active/grouped/total/recordTotal/revision/expandedGroups/cache/inFlight/loading/error/rowHeight. Grouped total là logical slots.¦¦console.log(grid.virtualState());
setGroupExpanded¦Mở/thu group path remote; anchorIndex tùy chọn giữ vị trí. Trả false nếu veto/no-op, true nếu accepted; không khẳng định đã nhận response. Chỉ grouped remote đang hoạt động.¦Anchor ở viewport hiện tại¦grid.setGroupExpanded([{field:'city',value:'Huế'}],true);
getExpandedGroups¦Danh sách paths group mở đã clone.¦¦console.log(grid.getExpandedGroups());
refresh¦Làm mới page hoặc cache virtual. Grouped refresh giữ expand, lấy revision mới.¦¦await grid.refresh();
getExportData¦Trả rows/columns hữu hiệu; scope all chỉ local. Page thường dùng page hiện tại; virtual dùng viewport visible, loại group headers/footers và từ chối dữ liệu chưa đủ.¦scope:page¦const {rows,columns}=await grid.getExportData({scope:'page'});¦Không fetch-all remote. Nếu cache chưa settle, thử lại sau khi tải.
exportCsv¦Return CSV from verified page/window, local all, selection or explicitly bounded verified remote all (nonvirtual record-paged only). Uses configured format and safety fences.¦legacy page/BOM true¦await grid.exportCsv({scope:'all',remoteAllLimit:500});¦Excel/PDF keep optional Reports and remote limits.
`);
add('GridEditOptions',`
save¦Callback remote create/update với row, previous|null, AbortSignal và MutationContext. commit xong Grid đọc lại.¦¦save:async (row,previous,signal,ctx)=>{const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':ctx.requestId},body:JSON.stringify({row,previous,kind:ctx.kind}),signal});if(!r.ok)throw Error('Save failed');}¦Backend kiểm tra request ID và thực hiện commit nguyên tử; không tự ghi vào production.
remove¦Callback remote delete: row, signal, context cùng requestId/kind.¦¦remove:async (row,signal,ctx)=>{const r=await fetch('/api/orders/'+encodeURIComponent(row.id),{method:'DELETE',headers:{'Idempotency-Key':ctx.requestId},signal});if(!r.ok)throw Error('Delete failed');}¦Ứng dụng kiểm soát timeout/commit conflict/idempotent retry.
`);
add('MutationContext',`
requestId¦ID yêu cầu mutation để backend chống ghi trùng trong retry.
kind¦create/update/delete theo thao tác Grid.
`);
add('WindowStore',`loaded¦Có metadata range đã đọc hợp lệ, khác zero-results đã kiểm chứng.¦false`);
add('GroupedReadRequest',`
expandedGroups¦Group paths đang mở; cha phải mở trước con.
includeFooters¦Yêu cầu trả footer logical rows.
requestId¦ID request phải echo.
revision¦Revision được Grid giữ từ range trước; nếu dữ liệu mới khác, yêu cầu refresh.
`);
add('GroupedReadResult',`
offset¦Echo offset request.
take¦Echo take request.
requestId¦Echo ID request.
total¦Tổng số logical slots (header/record/footer) sau expand.
recordTotal¦Tổng record sau filter, trước paging.
revision¦Token phiên bản snapshot nhất quán, string không rỗng.
aggregates¦Global aggregate theo toàn query được lọc.
rows¦Mảng GroupedEntry chính xác theo logical range yêu cầu.
`);
add('GroupedEntry',`
kind¦group, footer hoặc record: phân biệt shape response.
path¦Đường dẫn group tương ứng đầy đủ theo descriptors.
count¦Số record của group/header/footer, nhất quán trong cùng revision.
aggregates¦Tổng nhóm, đủ phép tính đã yêu cầu.
data¦Record thật ở entry kind:'record'.
`);
add('GroupPath',`field¦Field theo thứ tự group descriptors.
value¦Group scalar finite string/number/boolean/null.`);
add('GroupedWindowOptions',`
pageSize¦Logical rows per cache page (10–1000).¦100
maxPages¦Số page cache (3–30).¦5
maxInFlight¦Số request đồng thời 1–8.¦2
maxExpandedGroups¦Số group paths mở (1–1024).¦256
includeFooters¦Yêu cầu footer logical rows.¦true
requestTimeout¦Timeout request 1000–60000ms.¦15000
maxRows¦Tối đa logical rows 1–600000.¦500000
`);
add('GroupedWindowStore',`
inspectExpansion¦Validate remote logical path/state and inspect cached count/aggregates without changing cache, revision or requests.¦¦console.log(groupedWindow.inspectExpansion([{field:'city',value:'Huế'}],true));
constructor¦Tạo cache logical rows từ DataSource, groupedRead provider và notify callback.¦¦const groupedWindow=new GroupedWindowStore(ds,groupedRead,()=>console.log('loaded'),{pageSize:100,maxPages:5});
pageSize¦Kích thước page cache logical slots.¦100
maxPages¦Số cache pages tối đa.¦5
maxExpandedGroups¦Số paths mở tối đa.¦256
includeFooters¦Có footer trong protocol hay không.¦true
total¦Tổng logical slots, bằng 0 khi chưa có metadata.
loaded¦Đã có metadata hợp lệ.
recordTotal¦Số leaf records toàn filter.
revision¦Snapshot token hoặc null.
aggregates¦Global aggregate của snapshot, undefined trước tải.
cacheSize¦Số pages cache.
cachedRows¦Số logical entries đang cache.
inFlight¦Số request đang chờ.
loading¦Có pending reads hay không.
error¦Lỗi protocol/provider hoặc null.
expansionCount¦Số group paths đang mở.
get¦Đọc logical entry clone theo index hoặc undefined.¦¦console.log(groupedWindow.get(0));
getExpanded¦Đọc paths đang mở clone.¦¦console.log(groupedWindow.getExpanded());
isExpanded¦Kiểm tra path hiện mở.¦¦console.log(groupedWindow.isExpanded([{field:'city',value:'Huế'}]));
setExpanded¦Mở/thu path, trả bool thay đổi thực; mở cha trước con. Hủy cache/range cũ khi thay đổi.¦¦groupedWindow.setExpanded([{field:'city',value:'Huế'}],true);
reset¦Hủy range và reset cache; có thể giữ expansion/revision tùy flags.¦keepExpansion:false, keepRevision:false¦groupedWindow.reset({keepExpansion:true});
request¦Lấy logical range [start,end), giới hạn cache.¦¦groupedWindow.request(0,50);
dispose¦Hủy cache/pending; không reuse.¦¦groupedWindow.dispose();
`);
add('Functions',`
groupScalar¦Chuẩn hóa Date thành ISO, undefined thành null và xác minh scalar.¦¦console.log(groupScalar(new Date(2026,11,27)));
groupPathKey¦Tạo định danh JSON ổn định cho path field/value.¦¦console.log(groupPathKey([{field:'city',value:'Huế'}]));
`);
// Phase 3 draft only until integrated 0.3 declarations and test evidence freeze.
const numericSpec={id:'numerictextbox',name:'NumericTextBox',family:'Biểu mẫu',summary:'Nhập số theo locale, giới hạn, precision, spinner, validation strict và trạng thái read-only.',option:['NumericTextBoxOptions'],classes:['NumericTextBox'],types:[],funcs:['createNumericTextBox','parseNumber','createNumericFormatter'],init:"const widget=createNumericTextBox('#picker',{culture:'vi-VN',min:0,max:1000000,decimals:2,value:250000});"};
const firstDate=specs.findIndex(c=>c.id==='datepicker');specs.splice(firstDate,0,numericSpec);
specs.find(c=>c.id==='datetimepicker').option.unshift('DateTimeOptions');
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceVirtualOptions');
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceVirtualConfiguration');
typeDesc.ChoiceVirtualConfiguration='Direct detached native virtual geometry; range:true uses bounded revisioned logical server pages and retains configuration across rebind. Legacy boolean/loaded-only geometry remains unchanged.';
add('ChoiceVirtualConfiguration',`range¦Explicit revisioned logical remote range, paged.read or native remote DataSource; compatible geometry merged, conflicts rejected.¦false¦virtual:{range:true,itemHeight:36,maxHeight:216,maxPages:4}`);
for(const c of specs.filter(c=>['autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceVirtualValueMapper');
typeDesc.ChoiceVirtualValueMapper='Native bounded mapper for exact committed text or typed ComboBox field value; receives detached query with verified revision and AbortSignal, returns index/null or app-authoritative dataItem/null and matching revision.';
for(const c of specs.filter(c=>['autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceVirtualDataItemResult');
typeDesc.ChoiceVirtualDataItemResult='Detached app-authoritative dataItem projection at exact unfiltered revision; no guessed index or source-owned mutable model.';
add('ChoiceVirtualDataItemResult',`item¦Exact raw record or primitive, null means absent. Validated own data and native scope, bounded shape.¦¦item:{value:7,label:'Seven'}
revision¦Exact verified logical baseline revision.¦¦revision:query.revision`);
add('ChoiceVirtualConfiguration',`mapValueTo¦Direct native mapper result form: index verifies zero-based target page at exact revision; dataItem returns detached app-authoritative record/primitive with no guessed index.¦index¦mapValueTo:'index'
valueMapper¦AutoComplete/ComboBox native callback for unloaded exact single text or typed field ID, revision-attested index with actual page proof or detached dataItem scope verification. Implicit range:true.¦undefined¦valueMapper:async(value,query,signal)=>({index:null,revision:query.revision})`);
add('ChoiceWidget',`resolveVirtualValue¦Explicit retry of current single text or typed field virtual mapping, no fabricated selection or change event.¦¦await widget.resolveVirtualValue()`);
specs.find(c=>c.id==='theme').funcs.push('getTheme','resetTheme');
specs.find(c=>c.id==='theme').types.push('ThemeState');
specs.find(c=>c.id==='theme').summary='Theme theo host: 8 palette, light/dark/system, CSS token, getTheme/resetTheme.';
specs.find(c=>c.id==='grid').types.push('GridResizeOptions','ColumnPin');
specs.find(c=>c.id==='grid').summary='Grid DOM native: filter row/menu, grouped server virtual, pin trái/phải có fallback responsive, co giãn hàng thường, popup/inline/incell CRUD, CSV và toolbar report opt-in.';
Object.assign(typeDesc,{
 ChoiceVirtualOptions:'Legacy fixed-height loaded-window geometry; direct ChoiceVirtualConfiguration can also opt into revisioned remote range and mapper.',
 ThemeState:'Snapshot theo host; mode có thể system, resolvedMode thực tế light/dark. Tokens là inline --xv-* trên host.',
 GridResizeOptions:'Điều khiển resize cột và hàng thường. Virtual rows giữ chiều cao cố định; manual sizes trong instance, không tự persist JSON.',
 ColumnPin:'left, right hoặc false; requested pin có thể bị hạ xuống false khi viewport hẹp.',
 DateTimeOptions:'Kế thừa DateOptions, timeInterval và 12h/24h timeFormat cùng giới hạn ca mỗi ngày.'
});
add('NumericTextBoxOptions',`
value¦Giá trị số hữu hạn ban đầu hoặc null.¦null¦value:200000
min¦Giới hạn số dưới (finite, trong ±MAX_SAFE_INTEGER).¦Không ràng buộc dưới¦min:0
max¦Giới hạn số trên (finite, trong ±MAX_SAFE_INTEGER).¦Không ràng buộc trên¦max:1000000
step¦Mỗi lần tăng giảm spinner/phím mũi tên, số dương hữu hạn.¦1¦step:1000
decimals¦Số chữ số thập phân 0–12; round/truncate trước khi kiểm tra cận.¦2¦decimals:2
culture¦Locale Intl.NumberFormat dùng format và parse ký tự.¦vi-VN¦culture:'vi-VN'
useGrouping¦Hiển thị phân cách hàng nghìn theo locale khi input không focus.¦true¦useGrouping:false
placeholder¦Gợi ý lúc trống.¦Chuỗi rỗng¦placeholder:'Số tiền'
label¦Nhãn accessible cho spinbutton.¦Số¦label:'Số lượng'
disabled¦Tắt input và spinner.¦false¦disabled:true
readonly¦Chỉ đọc, khác disabled.¦false¦readonly:true
allowEmpty¦Cho phép giá trị null; valid() false nếu bắt buộc nhưng trống.¦true¦allowEmpty:false
spinner¦Hiện nút tăng/giảm.¦true¦spinner:false
onChange¦Committed number/null change; legacy first value and immutable event with sender, previous/value and input/spin/programmatic source. Default setters silent.¦¦onChange:function(value,e){console.log(this===e.sender,e.previous,e.value,e.source)}
`);
add('NumericTextBox',`
constructor¦Tạo control với host và NumericTextBoxOptions; factory tương đương.¦¦const widget=new NumericTextBox('#picker',{culture:'vi-VN',decimals:2});
element¦HTMLElement wrapper control.
input¦HTMLInputElement text có inputMode numeric/decimal, spinbutton semantics.
value¦Getter committed number/null; setter number, strict culture raw decimal string or null; silent default, no invalid mutation. Factor strings are raw values.¦¦widget.value(12345.67);
setValue¦Đặt giá trị trong bounds/precision; throw nếu sai; emit=false mặc định.¦emit=false¦widget.setValue(12345.67,true);
valid¦Kiểm tra input/required state trước submit. Không dùng giá trị cũ để bỏ qua lỗi nhập sai.¦¦if(!widget.valid()) throw Error('Số nhập chưa hợp lệ');
enable¦Bật/tắt control.¦true¦widget.enable(false);
setReadonly¦Thay trạng thái chỉ đọc.¦true¦widget.setReadonly(true);
destroy¦Gỡ event và DOM do widget tạo.¦¦widget.destroy();
`);
add('Functions',`
createNumericTextBox¦Tạo NumericTextBox độc lập locale, không jQuery.¦¦const widget=createNumericTextBox('#picker',{culture:'vi-VN',min:0,step:1000,decimals:0});
parseNumber¦Parse strict decimal theo locale, kiểm tra grouping, không số mũ, trả null nếu sai hoặc vượt MAX_SAFE_INTEGER. Kiểu JavaScript Number, không phải decimal chính xác tuyệt đối cho quyết toán tài chính.¦culture:'vi-VN'¦console.log(parseNumber('1.234,56','vi-VN')); // 1234.56
getTheme¦Đọc theme theo host; trả preset/mode/resolvedMode/density và inline tokens.¦¦console.log(getTheme('#app'));
resetTheme¦Gỡ cấu hình theme/--xv-* khỏi host, hủy system listener; không xóa inline style khác.¦¦resetTheme('#app');
`);
add('DateOptions',`
culture¦Supported Gregorian Intl BCP47 locale: defaults, week start, localized month/day names, numerals and AM/PM, strict parser and live patch; explicit vi-VN legacy preserved; no timezone conversion.¦vi-VN¦culture:'fr-FR'
firstDayOfWeek¦Ngày bắt đầu tuần 0 (Chủ nhật) đến 6 (Thứ bảy).¦1 (Thứ hai)¦firstDayOfWeek:1
disableDates¦Callback hoặc mảng Date để chặn chọn/commit ngày đó.¦Không có¦disableDates:date=>date.getDay()===0
`);
add('DateTimeOptions',`timeInterval¦Bước phút mỗi lần tăng/giảm bằng nút hoặc phím mũi tên, 1–1440. Không ép nhập tay theo bội số.¦30¦timeInterval:15`);
add('ChoiceOptions',`virtual¦Windowing danh sách item đã tải, chỉ render viewport và overscan. true giữ legacy; direct range:true activates revisioned logical server pages with explicit compatible geometry.¦false¦virtual:{itemHeight:40,maxHeight:280,overscan:4}¦Direct range requires revisioned paged or remote DataSource; a simple read remains loaded-only.`);
add('ChoiceVirtualOptions',`
itemHeight¦Chiều cao cố định item, 24–120 px.¦40¦itemHeight:40
maxHeight¦Chiều cao vùng cuộn danh sách, 80–640 px.¦280¦maxHeight:280
overscan¦Số items render thêm ngoài viewport, 0–20.¦4¦overscan:5
`);
add('ThemeOptions',`mode¦light, dark hoặc system theo OS preference.¦light khi host chưa có mode¦mode:'system'`);
add('ThemeState',`
preset¦Preset hiện tại của host.
mode¦Mode yêu cầu light/dark/system.
resolvedMode¦Mode effective light/dark sau OS preference.
density¦compact hoặc normal.
tokens¦Map inline --xv-* của host; không phản ánh toàn bộ computed CSS/inherited styles.
`);
add('GridOptions',`
resizable¦true hoặc object cho phép co giãn cột/hàng. Hàng chỉ resize ngoài virtual khi rows:true.¦true cho cột, false cho hàng¦resizable:{columns:true,rows:true,minRowHeight:28,maxRowHeight:320}
editable¦true hoặc GridEditOptions: popup mặc định; inline/incell tùy chọn trên row thường.¦false¦editable:{mode:'incell',create:()=>({id:Date.now(),name:'',amount:0})}¦Virtual read-only editing combinations phải theo capability matrix; lưu/hủy rõ ràng.
`);
add('GridColumn',`
pinned¦Yêu cầu pin trái, phải hoặc false. Effective pins có thể giảm trên viewport hẹp để giữ nội dung khả dụng.¦false¦pinned:'left'
locked¦Freeze leading left region; explicit lock configuration exposes user lock/unlock menu. Responsive effective lock can suspend while requested state persists.¦false¦locked:true
lockable¦False prevents user lock/unlock or pin menu changes; independent stickable policy remains.¦true¦lockable:false
sticky¦Opt-in original-position two-edge sticky column, lock wins; responsive effective suspension.¦false¦sticky:true
stickable¦Enable in-place sticky menu and API.¦false¦stickable:true
wrap¦Cho text cell xuống dòng, phù hợp row thường và auto-fit. Virtual vẫn fixed-height.¦false¦wrap:true
`);
add('GridResizeOptions',`
columns¦Cho phép kéo cạnh cột.¦true¦columns:true
rows¦Cho kéo chiều cao hàng thường ngoài virtual.¦false¦rows:true
minRowHeight¦Cỡ tối thiểu px, clamp 24–300.¦28¦minRowHeight:28
maxRowHeight¦Cỡ tối đa px, clamp min đến 1200.¦320¦maxRowHeight:180
maxRowSizes¦Giới hạn số ID lưu chiều cao trong instance (1–10000).¦5000¦maxRowSizes:2000
`);
add('GridEditOptions',`mode¦popup, inline hoặc incell. Trong incell chỉnh một field; row ID hiện hữu bất biến.¦popup¦mode:'incell'`);
add('Grid',`
pinColumn¦Đặt hướng pin cho field; false bỏ pin. Thao tác bị chặn khi editor draft đang mở.¦side:left¦grid.pinColumn('name','left');
getPinnedColumns¦Mảng {field, requested, effective}; requested có thể giữ nhưng effective false do viewport hẹp.¦¦console.log(grid.getPinnedColumns());
getRowHeight¦Đọc chiều cao custom theo ID hoặc rowHeight chuẩn.¦¦console.log(grid.getRowHeight(1));
resizeRow¦Đặt chiều cao theo stable row ID, clamp min/max, giới hạn map. Throw nếu virtual hoặc rows:false.¦¦grid.resizeRow(1,72);
resetRowHeight¦Bỏ kích thước custom cho ID hoặc tất cả.¦¦grid.resetRowHeight(1);
autoFitRow¦Đo nội dung cell của row đang render; ngoài virtual, rows:true.¦¦grid.autoFitRow(1);
autoFitRows¦Auto-fit tối đa 500 rows đang hiển thị; trả số ID đã xử lý.¦¦grid.autoFitRows();
editRow¦Open configured editor using exact owned bound TR or typed row ID. Popup works for loaded virtual records with authorized writer; inline nonvirtual.¦¦grid.editRow(grid.items()[0]);
editCell¦Open single field editor using exact owned bound data TD or typed ID and field. Incell only; rejects stale/foreign/readonly/header cells.¦¦grid.editCell(grid.items()[0].cells[1]);
cancelRow¦Cancel active record draft (including unsaved create) with cancel veto; prior staged edits and delete confirmation remain.¦¦grid.cancelRow();
closeCell¦Validate and save or stage the active single-field incell editor; false when invalid, vetoed, pending or wrong mode.¦¦await grid.closeCell();
cancelEdit¦Hủy editor đang mở nếu không mutation pending; bool kết quả.¦¦grid.cancelEdit();
getEditingState¦Trả active/mode/pending/fields của editor hiện tại.¦¦console.log(grid.getEditingState());
`);
// Verified correctness changes requested during integrated final audit.
add('DataSource',`
setQuery¦Gộp descriptor; filter/sort/group/take đổi reset offset 0 trừ khi truyền offset. read:false hủy đọc cũ, xóa data/total/groups/aggregates cũ thay vì trình bày dữ liệu stale.¦read=true¦await ds.setQuery({sort:[{field:'amount',dir:'desc'}],offset:0,take:50});¦Với read:false snapshot trống chưa xác minh zero-results; consumer tiếp theo cần read hoặc readWindow theo descriptor mới. requireVerified:true rejects canceled, stale, failed or unverified online reads; no second read or rollback of source query descriptors.
update¦Sửa record local theo stable ID; không cho đổi ID hoặc sửa tùy tiện khi ID trùng.¦¦await ds.update(1,{amount:300});
remove¦Native record, stable ID or live source handle. Local/batch, or configured verified remote mutation. Reject foreign/retired handles, altered snapshot ID, duplicate identity.¦¦await ds.remove(ds.at(0));
read¦Tính lại local hoặc đọc provider; hủy request cũ, bỏ stale response, từ chối malformed/duplicate remote rows. Lỗi provider vào snapshot.error.¦¦const state=await ds.read(); if(state.error)console.error(state.error);
`);
add('DataSourceOptions',`idField¦Field nhận diện record, own-property dotted path; stable ID duy nhất để mutation và remote range nhất quán.¦id¦idField:'id'¦Mutation local từ chối ID trùng; response remote phải chứa các hàng có identity hợp lệ, không trùng.`);
add('ChoiceOptions',`
read¦Lookup remote term + signal; khi từ khóa đổi, kết quả cũ bị xóa ngay và abort, response stale bị bỏ.¦Không có¦read:async (term,signal)=>{const r=await fetch('/api/lookup?q='+encodeURIComponent(term),{signal});if(!r.ok)throw Error('Lookup failed');return r.json();}
debounceMs¦MS chờ sau khi nhập; kết quả cũ không còn là lựa chọn hợp lệ trong thời gian debounce.¦300¦debounceMs:250
`);
add('MultiSelectOptions',`
value¦Mảng ID string/number hữu hạn, duy nhất. Constructor và setValue kiểm tra maxSelected.¦[]¦value:[1]¦Mảng sai kiểu, NaN/Infinity, giá trị lặp hoặc nhiều hơn maxSelected bị từ chối.
maxSelected¦Số tag tối đa, số nguyên không âm an toàn, áp dụng cả lựa chọn UI lẫn setValue.¦Không giới hạn cục bộ nếu không đặt; remote tối đa 200¦maxSelected:2
maxSelectedItems¦Explicit nonnegative numeric cap or null unlimited, including remote selected IDs across verified pages/ranges. Typed count, zero, keyboard/deselect/bulk.¦legacy remote 200 when omitted¦maxSelectedItems:null¦Each resolver request <=200, default four batches. Legacy omitted/maxSelected remote cap retained; large chip review 40 at a time.
`);
add('ChoiceWidget',`
setValue¦Đặt giá trị đúng kiểu của control; kiểm tra type, số hữu hạn và giới hạn/duplicate trong MultiSelect. emit=false mặc định.¦emit=false¦widget.setValue(1,true);¦MultiSelect dùng mảng ID duy nhất không vượt maxSelected. DropDownList dùng ID string/finite number hoặc null; text controls dùng string.
`);
add('NumericTextBoxOptions',`
decimals¦Số chữ số thập phân 0–12; round half-away-from-zero mặc định hoặc truncate nếu round:false, trước kiểm tra cận.¦2¦decimals:2¦Kiểu number không bảo đảm độ chính xác tài chính tuyệt đối; dùng decimal/integer minor unit cho quyết toán nếu cần.
`);
add('NumericTextBox',`
setValue¦Đặt số/null, chuẩn hóa theo round/decimals rồi kiểm tra cận; sai phạm vi throw. emit=false mặc định.¦emit=false¦widget.setValue(12345.67,true);
`);
add('Functions',`
parseNumber¦Parse strict decimal theo locale, kiểm tra grouping, không số mũ, trả null nếu sai, vượt MAX_SAFE_INTEGER hoặc mất chữ số khi chuyển Number.¦culture:'vi-VN'¦console.log(parseNumber('1.234,56','vi-VN')); // 1234.56¦Không nhận literal quá chính xác mà JavaScript Number làm mất chữ số. Không phải decimal kế toán.
`);
add('DataSnapshot',`
settled¦true sau page read/tính toán thành công đã xác minh; false khi remote ban đầu chưa đọc, read:false, đang tải hoặc lỗi. Chỉ dùng số liệu khi settled.¦false trước remote read hoặc descriptor-only¦const state=await ds.read(); if(state.settled && !state.error) console.log(state.total);
`);
add('DataSource',`
snapshot¦Bản sao data/total/groups/aggregates/query/loading/error/settled. data là page hiện tại; settled xác nhận lần đọc thành công.¦¦const state=ds.snapshot; if(state.settled)console.log(state.total);
setQuery¦Gộp descriptor; filter/sort/group/take đổi reset offset 0 trừ offset rõ. read:false hủy read cũ, xóa dữ liệu và metadata cũ, settled:false.¦read=true¦await ds.setQuery({sort:[{field:'amount',dir:'desc'}],offset:0,take:50});¦Với read:false snapshot chưa xác minh zero-results; consumer cần read/readWindow theo descriptor mới. requireVerified:true rejects canceled, stale, failed or unverified online reads; no second read or rollback of source query descriptors.
read¦Tính lại local hoặc đọc provider; hủy request cũ, bỏ stale, từ chối malformed/duplicate remote rows. Lỗi provider vào snapshot.error và settled:false.¦¦const state=await ds.read(); if(state.settled && !state.error) console.log(state.total);
`);
add('Grid',`
getExportData¦Trả rows/columns. Page thường phải settled; virtual dùng metadata cache riêng, chỉ xuất visible records đã tải, loại header/footer. all chỉ local.¦scope:page¦const {rows,columns}=await grid.getExportData({scope:'page'});¦Page chưa đọc, descriptor-only, pending, lỗi hoặc virtual range thiếu đều từ chối xuất; không giả file rỗng đã xác minh.
`);
// Alpha.3: independently authored migration-compatible behaviors.
specs.find(c=>c.id==='grid').types.push('GridColumnLayout','GridLayout','GridPageOptions','GridSortOptions','GridSearchOptions','GridFilterOptions','GridDistinctSuggestionOptions');
specs.find(c=>c.id==='datasource').types.push('BatchOperation');
specs.find(c=>c.id==='grid').summary='Grid native: server/grouped virtual, multi-sort, search, advanced pager, layout persistence, batch local, row resize, popup/inline/incell CRUD và exports.';
add('DataSourceOptions',`batch¦Giữ baseline cục bộ để lưu/hủy toàn lô thay đổi; không bật với read provider remote.¦false¦batch:true`);
add('DataSource',`
batchEnabled¦True khi bật local batch.¦false¦console.log(ds.batchEnabled);
at¦Canonical zero-based record index in local/verified remote scope. Detached default, model:true typed handle or model:true,unidentified:true for unique no-ID native record; modelAccess().at uses the model mode.¦¦const row=ds.at(0,{model:true}); console.log(row?.toJSON());¦No network lookup, group slots are not record indices.
get¦Typed unique stable ID in canonical loaded source, O(1) warm index. Detached default; model:true or modelAccess().get returns same exact source-owned native RecordHandle.¦¦const row=ds.get(1,{model:true}); console.log(row?.toJSON());¦Number 1 differs from string 1. Duplicate ID throws. No server lookup; not Kendo mutable Model.
indexOf¦O(1) warm canonical source index by typed unique ID, matching owned snapshot, or live source-owned handle. Own no-ID at/data snapshot by reference. -1 if absent/foreign/retired.¦¦console.log(ds.indexOf(ds.at(0)));¦Duplicate identity throws; verified loaded remote page or complete bounded collection only.
view¦Bản sao page rows hoặc group tree khi dữ liệu settled.¦¦console.log(ds.view());
total¦Tổng records đã xác minh; throw nếu read chưa settled.¦¦console.log(ds.total());
totalPages¦Số trang theo tổng settled và pageSize.¦¦console.log(ds.totalPages());
filter¦Getter không truyền đối số; setter filter typed hoặc null.¦¦await ds.filter({field:'name',operator:'contains',value:'An'}); console.log(ds.filter());
sort¦Getter/Setter mảng sort descriptors.¦¦await ds.sort([{field:'name',dir:'asc'}]); console.log(ds.sort());
group¦Getter/Setter group descriptors.¦¦await ds.group([{field:'city',dir:'asc'}]); console.log(ds.group());
aggregate¦Getter/Setter aggregate descriptors.¦¦await ds.aggregate([{field:'amount',aggregate:'sum'}]); console.log(ds.aggregate());
page¦Getter page 1-based; setter đọc trang được chỉ định.¦¦await ds.page(2); console.log(ds.page());
pageSize¦Getter/Setter số bản ghi mỗi trang; setter reset offset.¦¦await ds.pageSize(50); console.log(ds.pageSize());
applyBatch¦Kiểm tra toàn lô create/update/delete rồi mới đổi local source; không mutation nếu một operation sai.¦¦await ds.applyBatch([{kind:'update',id:1,patch:{amount:300}},{kind:'delete',id:2}]);¦Local-only; remote cần atomic transaction riêng.
getChanges¦Bản sao danh sách operation local chưa commit theo thứ tự.¦¦console.log(ds.getChanges());
getDirtyIds¦Các stable ID đã thay đổi trong lô local.¦¦console.log(ds.getDirtyIds());
hasChanges¦True khi batch có operation chưa sync/cancel; optional ID only checks that record.¦¦console.log(ds.hasChanges());
sync¦Commit baseline local và tính lại query; không gửi server.¦¦await ds.sync();
cancelChanges¦Khôi phục baseline local hoặc chỉ một typed ID; giữ nguyên những draft khác và tính lại query.¦¦await ds.cancelChanges();
`);
add('GridOptions',`
pageable¦Bật pager nâng cao, hoặc false ẩn; object cấu hình numeric pages, jump, page size và refresh.¦Pager trước/sau khi omitted¦pageable:{pageSizes:[10,20,50],buttonCount:5,input:true,refresh:true}
search¦Toolbar tìm kiếm đa cột, kết hợp OR giữa các field và AND với filter.¦false¦search:{fields:['name'],debounceMs:250}
sortable¦Boolean hoặc cấu hình single/multiple và cycle unsort.¦single¦sortable:{mode:'multiple',allowUnsort:true}
persistSelection¦Giữ ID qua page/query. false xóa selection khi descriptor đổi.¦true¦persistSelection:false
`);
add('Grid',`
getLayout¦JSON-safe layout cột, gồm version, thứ tự, width, hidden, pin. Không chứa dữ liệu/query.¦¦const layout=grid.getLayout();
restoreLayout¦Validate layout toàn bộ trước khi thay. Bỏ field cũ không tồn tại, thêm field mới theo config.¦¦grid.restoreLayout(grid.getLayout());
resetLayout¦Khôi phục cột về config ban đầu.¦¦grid.resetLayout();
saveLayout¦Lưu JSON layout vào Storage key do app chọn.¦localStorage¦grid.saveLayout('orders:v1');
loadLayout¦Đọc layout từ Storage; false nếu key chưa có; lỗi JSON/schema giữ nguyên grid.¦localStorage¦grid.loadLayout('orders:v1');
hideColumn¦Ẩn cột đã biết; luôn giữ ít nhất một cột hiển thị.¦¦grid.hideColumn('name');
lockColumn¦Freeze left by field or zero-based canonical leaf index; legacy post callback only.¦¦grid.lockColumn('name');
unlockColumn¦Unlock by field or canonical leaf index; legacy unpin compatibility.¦¦grid.unlockColumn('name');
items¦Return current owned native TR records including records without stable ID; excludes group/detail/header/placeholder/spacer rows, no additional fetch.¦¦console.log(grid.items().map(row => grid.dataItem(row)));
dataItem¦Read detached displayed record from exact owned bound HTMLTableRowElement, or lookup by typed stable ID. Stale/foreign/synthetic DOM rows return undefined, no remote fetch.¦¦console.log(grid.dataItem(grid.items()[0]), grid.dataItem(1));
setSelection¦Đặt IDs duy nhất, finite numbers hoặc strings; single tối đa một ID.¦¦grid.setSelection([1]);
search¦Áp search term ngay; UI search dùng debounce.¦¦await grid.search('An');
getSearch¦Term global search hiện tại.¦¦console.log(grid.getSearch());
`);
add('GridPageOptions',`
pageSize¦Initial owned source page size 1–10000 (logical grouped source max 1000); explicit source size and shared instance win.¦25¦pageSize:20
adaptiveMode¦Independent page-size widget auto mobile sheet or none; omitted inherits Grid.¦inherit¦adaptiveMode:'auto'
pageSizes¦true dùng mặc định 5,10,20,50,100; false ẩn; mảng số nguyên 1–10000, không trùng hoặc 'all' (opt-in, ≤500 bản ghi flat đã xác minh local/complete remote, không fetch-all).¦false¦pageSizes:[10,20,'all']
numeric¦Ẩn các nút trang số khi false.¦true¦numeric:false
previousNext¦Ẩn đầu/trước/sau/cuối khi false.¦true¦previousNext:false
alwaysVisible¦false ẩn pager khi tổng đã xác minh nhỏ hơn pageSize, hiện lại khi đủ hoặc đang tải.¦true¦alwaysVisible:false
buttonCount¦Số nút trang số 0–15; more-page buttons move to nearest unseen page.¦5
input¦Bật nhập số trang và nút Đến.
info¦Bật vùng range/total.¦true
refresh¦Bật nút tải lại.
responsive¦Compact theo chiều rộng pager ≤360px khi previousNext bật; giữ nút trước/sau.¦false¦responsive:true
messages¦Nhãn text first/previous/next/last/refresh/itemsPerPage/page/of/display/empty/all/morePages; display {0},{1},{2}.¦¦messages:{display:'{0}–{1} / {2}'}
`);
add('GridFilterOptions',`mode¦none,row,menu,both; cùng filterMode.¦menu
extra¦Hiện Thêm điều kiện và kết hợp Và/Hoặc trong menu.¦false¦extra:true
operators¦Map kiểu cột → toán tử hợp lệ và nhãn text; thứ tự khai báo giữ nguyên.¦Mặc định tiếng Việt¦operators:{number:{gte:'Từ',lte:'Đến'}}
distinctSuggestions¦Gợi ý giá trị cột string đã bật distinct; cần provider riêng nếu remote. mode menu (mặc định), row hoặc both; row lọc live, menu giữ draft.¦false¦distinctSuggestions:{mode:"both",minLength:2,take:20}`);
add('GridDistinctSuggestionOptions',`minLength¦Số ký tự tối thiểu, 1–200.¦2
take¦Số mục tối đa mỗi truy vấn, 1–50.¦20`);
add('GridSortOptions',`mode¦single hoặc multiple.¦single\nallowUnsort¦Cho cycle asc/desc/none.¦true`);
add('GridSearchOptions',`fields¦Field names có trong columns; mặc định cột string filterable.\ndebounceMs¦Độ trễ tìm kiếm UI.¦300\nplaceholder¦Placeholder search box.`);
add('GridColumnLayout',`field¦Field key hiện có.\nwidth¦Độ rộng pixel.\nhidden¦Trạng thái ẩn.\npinned¦left/right/false.\nsticky¦Optional independent in-place sticky state for opt-in layouts.`);
add('GridLayout',`version¦Version schema layout.¦1\ncolumns¦Danh sách layout cột theo thứ tự.`);
add('DateOptions',`readonly¦Cho xem nhưng không nhập/chọn UI.¦false¦readonly:true\nonOpen¦Callback khi popup mở.¦¦onOpen:()=>console.log('open')\nonClose¦Callback khi popup đóng.¦¦onClose:()=>console.log('close')`);
add('DatePicker',`
setReadonly¦Đặt readonly UI độc lập enabled.¦true¦widget.setReadonly(true);
readonly¦Alias setReadonly.¦true¦widget.readonly(true);
focus¦Focus vào input.¦¦widget.focus();
isOpen¦True khi popup đang mở.¦¦console.log(widget.isOpen());
toggle¦Mở hoặc đóng; omitted đảo trạng thái.¦¦widget.toggle();
min¦Getter bản sao Date hoặc setter Date/null. Giới hạn mới phải chứa giá trị hiện tại.¦¦console.log(widget.min());
max¦Getter bản sao Date hoặc setter Date/null.¦¦console.log(widget.max());
setBounds¦Validate cặp min/max và current value trước khi áp dụng.¦¦widget.setBounds(new Date(2026,0,1),new Date(2027,11,31));
`);
add('ChoiceOptions',`
readonly¦Khóa input, trigger, remove chips nhưng cho thay value programmatic.¦false¦readonly:true
onOpen¦Callback popup mở.¦¦onOpen:()=>console.log('open')
onClose¦Callback popup đóng.¦¦onClose:()=>console.log('close')
onSelect¦UI chọn item; return false để từ chối.¦¦onSelect:item=>!item.disabled
onDataBound¦After accepted actual render; remote virtual event.window includes logical range, recordTotal, entries and complete flag; renderedRows counts actual record TRs.¦¦onDataBound:e=>console.log(e.renderedRows,e.window?.recordTotal??e.snapshot.total)
onError¦Callback Error provider lookup.¦¦onError:error=>console.error(error.message)
`);
add('ChoiceWidget',`
getItems¦Bản sao danh sách data đã tải/lọc.¦¦console.log(widget.getItems());
items¦Actual owned rendered native option elements while open; excludes groups, placeholders, null optionLabel; empty when closed. No network call.¦¦console.log(widget.items());
dataItems¦Selected projected choices by default; raw:true returns actual primitives/canonical Choice/retained records in selection order; model:true returns only exact source-bound models. No fetch, unresolved omitted.¦¦console.log(widget.dataItems());
dataItem¦Projected detached Choice by loaded numeric index, selected item or current owned option; raw:true yields actual primitive, canonical Choice or retained raw record; model:true requires exact source and revision proof. Stale/foreign returns undefined.¦¦console.log(widget.dataItem(widget.items()[0]));
select¦Getter current data index or -1; setter loaded index, owned option node or complete nonvirtual local predicate. DropDownList indexMode:dropdown includes optionLabel at zero and permits predicate on the current verified nonvirtual remote view; deferred unbound default no fetch. Silent, reject stale/disabled/foreign, no fetch-all or virtual predicate.¦false¦widget.select(widget.items()[0]);
text¦Committed label or custom text; DropDownList and ComboBox also support a silent exact known text setter. MultiSelect joins labels.¦¦console.log(widget.text());
setText¦Silent bounded asynchronous exact text migration for DropDownList/ComboBox; paged query or unresolved callback, typed identity, duplicate/disabled rejected, custom ComboBox only, unbound ComboBox no read.¦¦await widget.setText("Hà Nội");
search¦Lookup term ngay, không debounce programmatic; open popup.¦¦await widget.search('An');
focus¦Focus input.¦¦widget.focus();
isOpen¦True nếu popup đang mở.¦¦console.log(widget.isOpen());
toggle¦Mở hoặc đóng popup.¦¦widget.toggle();
setReadonly¦Khóa input/trigger/chip UI; không disable programmatic setters.¦true¦widget.setReadonly(true);
readonly¦Alias setReadonly.¦true¦widget.readonly(true);
`);
// Alpha.4 remote batch contract and recovery.
specs.find(c=>c.id==='datasource').types.push('RemoteBatchRequest','RemoteBatchResult','RemoteBatchState','BatchDraft');
add('DataSourceOptions',`batch¦Bật transaction draft local hoặc remote paged; remote yêu cầu commitBatch.¦false¦batch:true
commitBatch¦Provider gửi toàn lô trong một server transaction. Nhận immutable request và AbortSignal, trả receipt matching.¦Không có¦commitBatch:async(req,signal)=>{const r=await fetch('/orders/atomic-batch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req),signal});if(!r.ok)throw Error('Commit reply unknown');return r.json();}`);
add('ReadResult',`revision¦Token opaque cho snapshot rows/count/aggregates; bắt buộc khi remote batch enabled.`);
add('DataSnapshot',`revision¦Revision từ page read đã xác minh (remote batch yêu cầu).`);
add('DataSource',`
remoteBatchEnabled¦true nếu dùng remote read + batch:true + commitBatch.¦false¦console.log(ds.remoteBatchEnabled);
applyBatch¦Validate và stage local/remote operations nguyên tử trên client. Remote giữ committed totals, stage theo revision và loaded rows.¦¦await ds.applyBatch([{kind:'update',id:1,patch:{amount:300}}]);
sync¦Local commit hoặc gửi một immutable remote batch request. Đồng thời share Promise; timeout/receipt sai giữ nguyên request để retry.¦¦await ds.sync();
cancelChanges¦Bỏ draft local hoặc remote có trạng thái rõ; optional ID cancels only that record before any remote submission; chặn nếu đang sync/uncertain.¦¦await ds.cancelChanges();
getBatchState¦Trạng thái transaction idle, staged, syncing, uncertain, conflict, rejected.¦¦console.log(ds.getBatchState());
pendingCount¦Số operation đã stage, không phải số row duy nhất.¦0¦console.log(ds.pendingCount());
getDraft¦Bản sao draft remote theo ID, row:null khi delete hoặc chưa materialize.¦¦console.log(ds.getDraft(1));
getPendingTransaction¦Frozen request đã gửi, phục vụ lưu an toàn do app quản lý và retry. Không chứa cookie, nhưng có dữ liệu nghiệp vụ.¦¦console.log(ds.getPendingTransaction()?.requestId);
recoverRemoteTransaction¦Khôi phục request chưa xác nhận vào source rỗng; không gửi mạng tự động. Giữ ID/payload.¦¦const saved=ds.getPendingTransaction(); if(saved)otherDs.recoverRemoteTransaction(saved);
`);
add('Grid',`saveChanges¦Sync cả batch, yêu cầu editor đang mở hoàn tất và batch enabled.¦¦await grid.saveChanges();
cancelChanges¦Hủy staged batch hoặc một bản ghi bằng typed ID; không hủy riêng sau khi gửi, không bỏ giao dịch uncertain.¦¦await grid.cancelChanges();`);
add('RemoteBatchRequest',`requestId¦ID bất biến cho idempotency replay.
baseRevision¦Revision server tại lúc stage đầu tiên.
operations¦Danh sách ordered batch operations, backend validate all-or-nothing.`);
add('RemoteBatchState',`phase¦Trạng thái vòng đời, uncertain chỉ được retry.
baseRevision¦Revision cố định của giao dịch.
requestId¦ID được freeze trước commit đầu tiên.
message¦Thông báo lỗi hoặc rejection (nếu có).`);
add('BatchDraft',`kind¦create, update hoặc delete.
row¦Bản sao draft, null nếu delete hoặc chưa có đủ data để phục hồi overlay.`);
// Alpha.5 cell mode; separate from row selection.
specs.find(c=>c.id==='grid').types.push('GridCell','GridCellRange');
add('GridOptions',`cellSelection¦Bật single hoặc multiple cell mode; khác row selectable, chỉ grid nonvirtual page phẳng settled.¦false¦cellSelection:'multiple'
allowCopy¦Enable native selected row/cell clipboard. true uses TSV; object delimiter/delimeter accepts one safe separator (e.g. comma). Formula strings sanitized.¦false¦allowCopy:{delimiter:','}
allowPaste¦Enable native atomic clipboard replace/insert on flat editable cell selection. Toolbar mode switch, explicit stable-ID row factory for insert, remote atomic batch required.¦false¦allowPaste:true
onCellSelectionChange¦Callback nhận bản sao IDs và fields được chọn.¦¦onCellSelectionChange:cells=>console.log(cells.length)`);
add('GridCell',`id¦Stable row ID.
field¦Field path của cột hiện hành.`);
add('GridCellRange',`start¦Cell bắt đầu vùng.
end¦Cell cuối vùng.`);
add('Grid',`selectCells¦Chọn vùng hình chữ nhật theo stable ID và field; append cho nhiều vùng.¦¦grid.selectCells([{start:{id:1,field:'name'},end:{id:2,field:'amount'}}]);
getSelectedCells¦Bản sao danh sách ô đã chọn.¦¦console.log(grid.getSelectedCells());
current¦Native current DOM cell getter/setter (rendered body ID/field or native leaf TH/TD). Focus and scroll without data selection or synthetic navigation event; virtual only rendered.¦¦grid.current({id:1,field:"name"});
currentCell¦Bản sao ô selection anchor cũ hoặc undefined.¦¦console.log(grid.currentCell());
cellIndex¦Index hiển thị của cột (0-based).¦¦console.log(grid.cellIndex({id:1,field:'name'}));
getSelectedCellData¦Giá trị gốc typed, gồm remote draft overlay.¦¦console.log(grid.getSelectedCellData());
selectionText¦Generate bounded copy text without writing clipboard. Pass includeHeaders and sparse=true for non-contiguous cells. Row selection uses visible fields.¦¦console.log(grid.selectionText(true,true));
copySelectionToClipboard¦Write actual selected row/cell values, optional visible leaf headers, sparse holes blank, safe quoting. Clipboard permission required.¦¦await grid.copySelectionToClipboard(true);
getPasteMode¦Current replace/insert mode.¦¦console.log(grid.getPasteMode());
setPasteMode¦Switch active paste mode. Insert requires synchronous row factory.¦¦grid.setPasteMode('insert');
pasteSelection¦Apply bounded TSV paste in current mode or explicit mode + insert startField. Replace validates whole cell operation; insert atomically creates rows from caller factory.¦¦await grid.pasteSelection('New\t12',{mode:'insert',startField:'name'});`);
// Alpha.6 fill, selected export and runtime editing.
add('GridOptions',`allowFill¦Bật fill handle lặp typed values xuống/phải; yêu cầu multiple cell selection và editable.¦false¦allowFill:true
onPaste¦Callback trước atomic stage, trả false để hủy; cell IDs/fields đã validate.¦¦onPaste:cells=>cells.length<10000`);
add('Grid',`fillSelectionTo¦Lặp mẫu typed từ vùng liên tục xuống/phải; không đổi formula string, Date hay kiểu số qua TSV.¦¦await grid.fillSelectionTo({id:4,field:'name'},'down');
selectedKeyNames¦Stable ID của rows hoặc unique row IDs của selection ô.¦¦console.log(grid.selectedKeyNames());
getSelectedData¦Default export rows and column metadata; explicit mapped mode returns exact rendered selected values by typed ID and field path, including sparse cell selection.¦¦console.log(grid.getSelectedData({mode:'mapped'}));
exportSelectedToCSV¦CSV có headers của đúng cột/hàng đã chọn; bảo vệ formula strings.¦¦console.log(grid.exportSelectedToCSV());
disableEditing¦Tắt editor đã cấu hình, giữ pending batch, không cho giữa editor.¦¦grid.disableEditing();
enableEditing¦Bật lại editor đã cấu hình; không bỏ validation.¦¦grid.enableEditing();
addRow¦Mở create editor nếu local hoặc remote có contract hợp lệ.¦¦grid.addRow();
removeRow¦Mở dialog xác nhận xóa row đã tải theo ID.¦¦grid.removeRow(1);`);
// Alpha.7 detail rows and typed groups.
specs.find(c=>c.id==='grid').types.push('GridDetailContent','GridDetailContext','GridDetailEvent','GridGroupPath','GridGroupExpansionSource','GridGroupExpansionIntent','GridGroupExpansionGroup');
add('GridOptions',`detailTemplate¦Render text/Node hoặc async content + dispose trong Grid nonvirtual. AbortSignal hủy khi detail không còn current.¦Không có¦detailTemplate:(row,{signal})=>{signal.throwIfAborted();return 'Đơn '+row.id}
onDetailInit¦Callback sau khi content current gắn vào DOM, nhận ID, row clone, host.¦¦onDetailInit:e=>console.log(e.id)
onDetailExpand¦Callback khi mở detail theo ID.¦¦onDetailExpand:e=>console.log(e.id)
onDetailCollapse¦Callback khi explicit thu gọn detail.¦¦onDetailCollapse:e=>console.log(e.id)
onBeforeGroupExpand¦Cancellable before group expand; actual sender/this, owned row and bounded associated group; false or preventDefault before any request/mutation.¦¦onBeforeGroupExpand:e=>{if(e.group&&e.group.count>100)e.preventDefault()}
onBeforeGroupCollapse¦Cancellable before group collapse; sender/this, owned row, group and veto preserves logical total, cache/revision and requests.¦¦onBeforeGroupCollapse:e=>{if(e.source==="keyboard")return false}
onGroupExpand¦Callback typed group path sau expand; ordinary server logical page chỉ sau commit xác minh.¦¦onGroupExpand:path=>console.log(path)
onGroupCollapse¦Callback typed group path sau collapse; ordinary server logical page chỉ sau commit xác minh.¦¦onGroupCollapse:path=>console.log(path)`);
add('GridDetailContext',`signal¦AbortSignal gắn với detail mount.
id¦Stable row ID.`);
add('GridDetailEvent',`id¦Stable row ID.
row¦Bản sao master record.
host¦Detail host nếu content đã mount.`);
add('GridGroupExpansionIntent',`sender¦Actual native Grid instance and regular callback this.
path¦Detached typed group path.
expanded¦Proposed expansion state.
previousExpanded¦Prior state.
source¦Pointer, keyboard/assistive activation or programmatic.
mode¦Conventional, local/bounded/ordinary logical group paging or remote grouped virtual.
group¦Associated detached typed group with bounded loaded items/completeness when available; omitted for uncached programmatic remote paths.
element¦Native group row currently rendered if available.
defaultPrevented¦Readonly veto state.
preventDefault¦Synchronously veto before any expansion mutation/request.`);
add('GridGroupExpansionGroup',`field¦Associated group field.
value¦Typed group value.
path¦Detached group path.
count¦Verified record count.
aggregates¦Requested group aggregates.
hasSubgroups¦Whether another grouping level exists.
items¦Optional detached loaded tree within 256 entries.
itemsComplete¦True only for complete loaded subtree; false for subset or omission.`);
add('GridGroupPath',`field¦Field của group descriptor.
value¦Group value typed; local phân biệt Date, string, number, boolean/null/undefined.`);
add('Grid',`expandRow¦Mở chi tiết ID đang tải và hiển thị, tối đa 100 expansions.¦¦grid.expandRow(1);
collapseRow¦Thu gọn, abort async và cleanup detail.¦¦grid.collapseRow(1);
getExpandedRows¦Stable IDs đang mở trong page hiện tại.¦¦console.log(grid.getExpandedRows());
expandGroup¦Expand typed path conventional group hoặc remote grouped logical path.¦¦grid.expandGroup([{field:'city',value:'Hà Nội'}]);
collapseGroup¦Collapse typed path; không thay đổi totals.¦¦grid.collapseGroup([{field:'city',value:'Hà Nội'}]);`);
// Alpha.8 row pinning and pointer reorder.
specs.find(c=>c.id==='grid').types.push('RowPin','GridColumnChange','GridColumnResizeEvent','GridColumnLockEvent','GridColumnStickyEvent','GridRowChange','GridPinnableOptions','GridReorderableOptions','GridRowReorderOptions','GridRowReorderEvent');
typeDesc.GridPinnableOptions='Typed persistent local row pin initialization, edge policy and detached row eligibility; page scope optional.';
add('GridPinnableOptions',`top¦Initial unique typed top pin IDs (maximum 20 total).¦[]¦top:[1]
bottom¦Initial unique typed bottom pin IDs, disjoint from top.¦[]¦bottom:[3]
pinRowLocation¦Single-edge toggle or both-edge cycle/menu; limits new pins and initial configuration.¦both¦pinRowLocation:'bottom'
menu¦Opt-in explicit accessible top/bottom/unpin action menu in the owned first data cell; both-edge only, legacy cycle default.¦false¦menu:true
isRowPinnable¦Exact true permits pinning detached record; exceptions or stale source fail closed.¦¦isRowPinnable:({dataItem})=>dataItem.amount>0
persist¦Object mode defaults true for complete local flat nonvirtual source; false preserves page scope.¦true¦persist:true
`);
add('GridOptions',`pinnable¦Boolean: current-page pinning. Object: typed top/bottom IDs, pinRowLocation and detached isRowPinnable predicate; persistent complete local flat rows across paging/filter/sort and state restoration without changing query totals or page exports. Maximum 20; persistent remote/grouped/virtual/cell-range unsupported.¦false¦pinnable:{top:[1],bottom:[3],persist:true,isRowPinnable:({dataItem})=>dataItem.amount>0}
rowReorderable¦Legacy row handle local flat unsorted/unfiltered nonbatch, no pins. Selected current-page rows move together; direct API remains single.¦false¦rowReorderable:true
reorderable¦Boolean legacy columns or object columns/rows. Canonical rows:true requires selected rows when selectable; optional clickMoveClick and explicit group-scoped external event. Local flat rows only, no automatic cross-source transfer.¦false¦reorderable:{rows:{clickMoveClick:true,dropGroup:'orders'},columns:true}
onRowPin¦Callback khi explicit pin.¦¦onRowPin:e=>console.log(e.ids)
onRowUnpin¦Callback khi explicit unpin.¦¦onRowUnpin:e=>console.log(e.ids)
rowReorder¦Canonical cancellable user row movement before default: live owned row/rows, typed IDs, page and source indexes, sender/this. Group-scoped external target event has oldIndex=-1, sourceGrid, detached records and no automatic transfer.¦¦rowReorder(e){if(e.newIndex===0)e.preventDefault()}
onRowReorder¦Legacy post-commit source order callback, full-source indexes.¦¦onRowReorder:e=>console.log(e.newIndex)
onRowResize¦Callback height sau resize.¦¦onRowResize:e=>console.log(e.height)
onColumnReorder¦Callback field và canonical old/new index.¦¦onColumnReorder:e=>console.log(e.field)
onColumnResize¦Sau width commit: field, oldWidth/newWidth và legacy width, detached column, sender; preview không phát, cancel rollback.¦¦onColumnResize:e=>console.log(e.oldWidth,e.newWidth)
onColumnHide¦Callback field explicit hide.¦¦onColumnHide:e=>console.log(e.field)
onColumnShow¦Callback field explicit show.¦¦onColumnShow:e=>console.log(e.field)
columnLock¦Canonical post user lock event, sender/this and detached actual column metadata; no programmatic or restore event.¦¦columnLock(e){console.log(e.column.field)}
columnUnlock¦Canonical post user unlock event, sender/this and detached actual column metadata.¦¦columnUnlock(e){console.log(e.column.field)}
onColumnLock¦Legacy post callback on lockColumn or actual lock menu.¦¦onColumnLock:e=>console.log(e.field)
onColumnUnlock¦Legacy post callback on unlockColumn or actual unlock menu.¦¦onColumnUnlock:e=>console.log(e.field)
columnStick¦Canonical user-origin post in-place sticky event, sender/this and detached column.¦¦columnStick(e){console.log(e.column.field)}
columnUnstick¦Canonical user-origin post release; declaration order preserved.¦¦columnUnstick(e){console.log(e.column.field)}
onColumnStick¦Legacy post callback.¦¦onColumnStick:e=>console.log(e.field)
onColumnUnstick¦Legacy post callback.¦¦onColumnUnstick:e=>console.log(e.field)`);
add('GridReorderableOptions',`columns¦Enable column movement within current pin region.¦false
rows¦Enable local selected row drag, keyboard or object clickMoveClick/group-scoped external event.¦false¦rows:{clickMoveClick:true,dropGroup:'orders'}`);
typeDesc.GridRowReorderOptions='Canonical local row interaction options. Same-grid default; explicit named group for callback-only external target event.';
add('GridRowReorderOptions',`clickMoveClick¦First activate the drag handle, then activate a valid target row to place before/after. Keyboard Enter or Space chooses before; Escape cancels.¦true in canonical rows mode¦clickMoveClick:false
dropGroup¦Exact named opt-in group on both Grid instances for external event, target must handle rowReorder. No automatic transfer.¦undefined¦dropGroup:'orders'`);
add('GridRowReorderEvent',`sender¦Actual Grid instance: same-grid owner or external destination.
row¦Live owned origin row before mutation.
rows¦Readonly selected moving row elements in source order.
target¦Live owned target row.
ids¦Immutable typed moved IDs in source order.
sourceGrid¦Actual origin Grid instance; record schemas may differ for external drops.
external¦True for explicitly group-scoped external destination notification; no default transfer.
records¦Readonly array of detached source record snapshots in source order.
oldIndex¦Origin former zero-based page-relative row index; -1 for external destination.
newIndex¦Same-grid proposed origin page index or external destination page insertion index.
oldSourceIndex¦Actual origin former full-source index even for external.
newSourceIndex¦Same-grid proposed origin index or external destination full-source insertion index.
insertIndex¦Same-grid full-source block insertion after removing moved rows; external full-source destination insertion before any transfer.
position¦Before or after target.
source¦Pointer or keyboard.
defaultPrevented¦Whether default movement was vetoed.
preventDefault¦Cancel default movement.`);
add('GridRowChange',`ids¦Stable row IDs.
side¦Pin top hoặc bottom, nếu có.
oldIndex¦Source index trước reorder.
newIndex¦Source index sau reorder.
height¦Height sau manual resize.`);
add('GridColumnStickyEvent',`sender¦Actual Grid instance.
column¦Detached updated metadata.
field¦Canonical field.
sticky¦Requested sticky state.
previousSticky¦Prior state.
source¦User menu only.`);
add('GridColumnLockEvent',`sender¦Actual Grid instance.
column¦Detached updated column metadata, locked reflects requested freeze.
field¦Canonical field key.
locked¦Requested current lock state.
previousLocked¦Previous requested lock state.
source¦User column menu origin only.`);
add('GridColumnChange',`field¦Column field.
oldIndex¦Canonical index trước reorder.
newIndex¦Canonical index sau reorder.
oldWidth¦Width trước resize.
width¦Width sau resize.
side¦Native pin side.`);
add('GridColumnResizeEvent',`field¦Resized leaf field.
oldWidth¦Pixel width at beginning of committed resize.
width¦Final width, legacy name.
newWidth¦Final width alias.
column¦Detached column configuration after resize.
sender¦Actual Grid instance.`);
add('Grid',`pinRows¦Ghim typed IDs từ page hiện tại hoặc toàn bộ local source với persistent pinnable object; predicate/edge/unique verified atomically, detail closed; không đổi totals hay source.¦¦grid.pinRows([1,2],'top');
unpinRows¦Bỏ ghim IDs.¦¦grid.unpinRows([1]);
getPinnedRows¦Requested và effective side khi viewport đủ.¦¦console.log(grid.getPinnedRows());
reorderRow¦Đổi thứ tự row trước/sau target cùng trang local, không group/sort/filter/batch/pin.¦¦await grid.reorderRow(1,2,'after');
autoFitColumn¦Đo cột đang render.¦¦grid.autoFitColumn('name');
autoFitColumns¦Đo danh sách cột hoặc tất cả visible.¦¦grid.autoFitColumns(['name','amount']);
stickColumn¦Opt-in stickable column sticks at either edge without changing order, field/index; legacy grids retain edge pin.¦¦grid.stickColumn('name');
unstickColumn¦Release opt-in sticky or legacy pin by field/index.¦¦grid.unstickColumn('name');`);
// Alpha.9 distinct typed facet filter.
specs.find(c=>c.id==='grid').types.push('DistinctValue','DistinctItem','DistinctQuery','DistinctResult','DistinctRead');
add('GridOptions',`distinctFilters¦Bật checkbox value menu cho local columns; remote chỉ khi column.distinct provider.¦false¦distinctFilters:true
onFilter¦Callback field/filter trước apply, false veto.¦¦onFilter:e=>e.field!=='readonly'
onColumnMenuInit¦Một lần khi mỗi menu host render lần đầu.¦¦onColumnMenuInit:e=>console.log(e.field)
onColumnMenuOpen¦Callback mỗi lúc menu mở.¦¦onColumnMenuOpen:e=>console.log(e.field)
onFilterMenuInit¦Callback sau dựng control của condition/distinct panel.¦¦onFilterMenuInit:e=>console.log(e.mode)
onFilterMenuOpen¦Callback mỗi lần vào submenu.¦¦onFilterMenuOpen:e=>console.log(e.mode)`);
add('GridColumn',`distinct¦true bật local value list, false tắt, remote DistinctRead provider.¦false¦distinct:true`);
add('Grid',`getDistinctValues¦Đọc typed values/count theo full filtered local hoặc remote provider, loại riêng filter do cột này quản lý.¦¦console.log(await grid.getDistinctValues('city',{term:'Hà',offset:0,take:50}));
getDistinctSelection¦Clone values đã chọn riêng của cột.¦¦console.log(grid.getDistinctSelection('city'));
setDistinctFilter¦Áp OR exact typed values, tối đa 100; [] xóa filter cột.¦¦grid.setDistinctFilter('city',['Hà Nội','Đà Nẵng']);`);
add('DistinctItem',`value¦Typed scalar (null gồm missing).
count¦Số records match trong filter scope.
label¦Optional display label; không dùng làm identity.`);
add('DistinctQuery',`field¦Field cần distinct.
filter¦Các filter còn lại, giữ base/search.
term¦Search text.
offset¦Offset vào distinct values.
take¦Tối đa 100 distinct values mỗi request.`);
add('DistinctResult',`items¦Distinct typed page.
total¦Tổng unique values khớp term, không phải record total.`);
add('FilterLeaf',`strictType¦Chỉ eq/neq: Date không đồng nhất number, number không đồng nhất string; dùng false/absent để giữ behavior cũ.¦false¦strictType:true`);
// Alpha.10 DataSource lifecycle.
specs.find(c=>c.id==='datasource').types.push('DataSourceChangeAction','DataSourceRequestKind','DataSourceRequestOutcome','DataSourceRequestStart','DataSourceRequestEnd','DataSourceEventMap','DataSourcePushEvent','PushUpdateOptions','PushRevision','DataSourceEventHandler');
add('DataSourceOptions',`page¦Initial one-based page, local clamp.¦1¦page:2
events¦Typed change/error/requestStart/requestEnd/sync/push handlers.¦¦events:{requestStart:e=>console.log(e.kind)}
onListenerError¦Notification for callback exception; must not break transaction.¦¦onListenerError:e=>console.error(e)`);
add('DataSource',`create¦Static factory with DataSource/array/options.¦¦const ds2=DataSource.create([{id:1,name:'An'}]);
on¦Subscribe typed lifecycle event; returns unsubscribe.¦¦const off=ds.on('requestEnd',e=>console.log(e.outcome)); off();
off¦Unsubscribe handler or all listeners for type.¦¦ds.off('requestEnd');
skip¦Current descriptor offset.¦0¦console.log(ds.skip());
aggregates¦Clone verified aggregate metadata.¦¦console.log(ds.aggregates());
data¦Getter clones local source or remote loaded page; setter local replace only.¦¦console.log(ds.data());
fetch¦Use settled data or share pending read, callback on verified result.¦¦await ds.fetch(s=>console.log(s.total));
add¦Append/create using stable ID; local or staged remote batch.¦¦await ds.add({id:3,name:'Chi'});
insert¦Append with row or insert(index,row) local.¦¦await ds.insert(0,{id:4,name:'Dũng'});
pushCreate¦Apply authoritative append atomically, local or complete all-client HTTP with exact base/new revision, no dirty or outbound read/write.¦¦await ds.pushCreate({id:7,name:'Giang'});
pushUpdate¦Atomic authoritative local or revision-proven complete all-client HTTP update; unknown IDs rejected unless explicit upsert:true, no dirty or transport writes.¦¦await ds.pushUpdate([{id:1,name:'An mới'},{id:9,name:'Mới'}],{upsert:true});
pushDestroy¦Remove local or revision-proven complete all-client HTTP records/handles/IDs atomically without dirty sync. Partial server pages must refresh.¦¦await ds.pushDestroy([ds.at(0),2]);
pushInsert¦Atomic indexed authoritative local or revision-attested complete all-client HTTP insertion of one record or array, whole original source not page.¦¦await ds.pushInsert(0,[{id:8,name:'Hà'},{id:9,name:'An'}]);
pushMove¦Move one or more typed record references to final complete source index, local or revision-attested all-client HTTP. Legacy numeric/numeric is ID,index; index-first ID uses array or pushMoveAt.¦¦await ds.pushMove(2,[8,9]);
pushMoveAt¦Explicit index-first authoritative local move; also revision-attested complete all-client HTTP move. Final zero-based insertion position after removal; IDs/records/handles or array.¦¦await ds.pushMoveAt(2,8);`);
add('DataSourceRequestStart',`requestId¦Monotonic local request ID.
kind¦read/window/sync.
query¦Cloned query for the logical request.
preventDefault¦Veto before provider invoked.`);
add('DataSourceRequestEnd',`requestId¦ID matches requestStart.
kind¦read/window/sync.
query¦Cloned query at start.
outcome¦Success/error/aborted/canceled/conflict/rejected/uncertain.
error¦Error for failures if present.`);
add('DataSourceEventMap',`change¦Typed action and cloned snapshot.
error¦Request error with kind/ID.
requestStart¦Cancellable remote request.
requestEnd¦Exactly one event per started logical request.
sync¦Verified commit.
push¦Committed authoritative local or complete revision-attested remote push event; detached item snapshots, actual sender and this, native kind plus canonical type.`);
add('DataSourcePushEvent',`sender¦Actual DataSource instance.
kind¦Legacy operation including insert and move.
type¦Create/update/destroy or native move, insert maps to create.
ids¦Detached typed affected IDs in input order.
items¦Detached affected records, pre-delete and post-create/update/move.
revision¦Exact detached base/new revision only for committed complete remote delta.`);
add('PushUpdateOptions',`upsert¦Explicit opt-in append unknown IDs; default false rejects unknown rows atomically.
revision¦Exact caller-attested base/new revision for complete all-client HTTP only.`);
add('PushRevision',`baseRevision¦Exact current loaded complete collection token.
revision¦Distinct caller-attested next authoritative nonrepeating token; latest 256 accepted push revisions reject reuse.`);
typeDesc.DataSourcePushEvent='Committed authoritative local or complete remote delta event with actual sender, detached affected rows/typed IDs and exact remote revision; insert maps create, native move.';
typeDesc.PushUpdateOptions='Explicit opt-in upsert and optional complete remote revision proof; strict existing-ID update remains default.';
typeDesc.PushRevision='Exact caller-attested authoritative revision pair for fully verified bounded all-client HTTP source; server-paged/mixed sources must refresh.';
typeDesc.DataSourceEventHandler='Typed event handler context; push callback this is the DataSource, other native events retain their existing callback contract.';

// Alpha.11 DataSource schema + declarative read transport.
specs.find(c=>c.id==='datasource').types.push('DataSchema','DataModel','DataField','SchemaSelector','HttpReadOptions','DataTransport');
specs.find(c=>c.id==='datasource').classes.push('RecordSchema');
add('DataSourceOptions',`schema¦Optional response envelope and typed record model.¦¦schema:{model:{id:'id',fields:{amount:{type:'number',required:true}}}}
transport¦Declarative HTTP or callback-style read and optional create/update/destroy. Callbacks receive data, signal, success/error; custom mapping, bounded timeout, typed idempotent receipts and explicit retry. Exclusive with root read provider.¦¦transport:{read:{url:'/api/orders',method:'POST'}}`);
add('DataSchema',`parse¦Transform response before selectors.¦¦parse:r=>r.payload
data¦Own-property path or selector callback for record array.¦data¦data:'payload.rows'
total¦Verified count, number not inferred from length.¦total¦total:'payload.total'
aggregates¦Aggregate metadata selector.¦aggregates¦aggregates:'payload.summary'
groups¦Paged group tree selector, leaf IDs match page.¦groups¦groups:'payload.groups'
revision¦Authoritative revision selector.¦revision¦revision:'payload.revision'
errors¦Optional application error selector.¦¦errors:'errors'
model¦Model metadata and typed field rules.¦¦model:{id:'id',fields:{id:{type:'number'}}}`);
add('DataModel',`id¦Stable ID field/path; conflicts with different idField rejected.¦id¦id:'id'
fields¦Top-level field config keyed by field name.¦¦fields:{amount:{type:'number',required:true}}`);
add('DataField',`type¦string/number/boolean/date; strict scalar conversion.¦¦type:'number'
required¦Missing undefined rejected.¦false¦required:true
nullable¦Explicit null allowed only if true.¦false¦nullable:true
readOnly¦Scalar cannot change on existing user mutation.¦false¦readOnly:true
defaultValue¦Cloned value used on create, not remote load.¦¦defaultValue:false
parse¦Idempotent custom field parser; normalized by type.¦¦parse:v=>String(v).trim()
validate¦True or error message/false on cloned field and full row.¦¦validate:v=>typeof v==='number'&&v>=0`);
add('HttpReadOptions',`url¦HTTP(S) relative in browser or absolute; no embedded credentials, hash or redirect.¦¦url:'/api/orders'
method¦GET or POST JSON.¦GET¦method:'POST'
headers¦Explicit Fetch headers.¦¦headers:{'Accept':'application/json'}
credentials¦Fetch credentials policy.¦same-origin¦credentials:'omit'
parameterMap¦Map cloned query to plain object; GET URL params or POST JSON.¦¦parameterMap:q=>({skip:q.offset,take:q.take})`);
add('DataTransport',`read¦Declarative HTTP read config.¦¦read:{url:'/api/orders',method:'POST'}`);
add('RecordSchema',`constructor¦Independent model/response adapter.¦¦const schema=new RecordSchema({model:{id:'id',fields:{amount:{type:'number'}}}});
idField¦Stable id path resolved from model or idField.
hasModel¦True if model explicitly configured.
create¦Normalize new record and explicit defaults.¦¦const row=schema.create({id:1,amount:10});
load¦Normalize loaded record, no create defaults.¦¦const row=schema.load({id:1,amount:'10'});
rows¦Validate and normalize array, duplicate model IDs rejected.¦¦const rows=schema.rows([{id:1,amount:'10'}]);
update¦Normalize changed fields, validate whole record, enforce readonly and ID.¦¦const next=schema.update({id:1,amount:10},{amount:20});
response¦Normalize read response with query context; DataSource also verifies page length.¦¦const result=schema.response({data:[{id:1,amount:'10'}],total:1},ds.query);`);

// Alpha.12 remote choice pages and mapping.
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id))){
 c.types.push('ChoiceFilter','ChoiceQuery','ChoicePageResult','ChoicePageOptions','ChoicePageState','ChoiceSourceOptions','ChoiceResolveSelectionOptions');
 c.funcs.push('mapChoices','validateChoicePage');
}
add('ChoiceOptions',`paged¦Bounded remote page provider; exclusive with read callback.¦¦paged:{pageSize:20,read:async(q,s)=>({items:[],total:0})}
dataSource¦Native primitive array, mapped record array, plain own DataSourceOptions configuration or native DataSource instance. Inline source is widget-owned.¦¦dataSource:[{id:1,title:'An'}],dataTextField:'title',dataValueField:'id'
dataTextField¦Own-property path for display label.¦label¦dataTextField:'title'
dataValueField¦Own-property path for stable choice ID.¦value¦dataValueField:'id'
dataDisabledField¦Optional path for disabled boolean.¦¦dataDisabledField:'inactive'
filter¦contains/startswith/endswith/eq or none. none keeps list unfiltered, select-only prefix navigation on loaded records, text-choice editing without search requests. Remote descriptor sends blank term; default contains preserved.¦contains¦filter:'startswith'
ignoreCase¦Case-insensitive matching and remote flag.¦true¦ignoreCase:false
onFiltering¦Cancellable query callback before request/debounce.¦¦onFiltering:q=>q.term!=='block'`);
add('ChoiceSourceOptions',`items¦Native Choice array, optional bounded seed for remote.
dataSource¦Native primitive/record array, plain own native DataSourceOptions or instance, local live or bounded independent remote.
dataTextField¦Label path.
dataValueField¦ID path.
dataDisabledField¦Disabled boolean path.
read¦Legacy term lookup.
paged¦Remote page read/resolver.`);
add('ChoiceQuery',`term¦Accepted search text.
offset¦Zero-based server offset.
take¦Requested page size 1–200.
filter¦Typed filter operator.
ignoreCase¦Case flag.`);
add('ChoicePageOptions',`read¦Read a verified page with AbortSignal.¦¦read:async(q,s)=>({items:[],total:0})
pageSize¦Between 1 and 200.¦50¦pageSize:20
resolveValues¦Resolve requested selected missing IDs; never more than 200 per provider call. Large explicit MultiSelect uses serial atomic bounded batches.¦¦resolveValues:async(ids,s)=>ids.map(value=>({value,label:String(value)}))`);
add('ChoiceResolveSelectionOptions',`maxBatches¦Bounded per-invocation label requests for large explicit remote MultiSelect, integer 1–20; default 4; each <=200 IDs.¦4¦maxBatches:8`);
add('ChoicePageResult',`items¦Exactly the requested page length consistent with total.
total¦Safe nonnegative total for current term.`);
add('ChoicePageState',`term¦Accepted search descriptor.
offset¦Current requested/verified offset.
take¦Page size.
total¦Verified total or null while pending/error.
loading¦Pending page read.
settled¦True only after verified result.
error¦String message if failure.`);
add('ChoiceWidget',`getPageState¦Verified page metadata, requires paged source.¦¦console.log(widget.getPageState());
goToPage¦Go to one-based page when popup open and settled.¦¦await widget.goToPage(2);
resolveSelection¦Resolve selected missing IDs; large explicit MultiSelect default 4 sequential requests (maxBatches 1–20), each <=200, without selection change events.¦¦await widget.resolveSelection({maxBatches:8});¦Unverified labels remain IDs. Stale/rebound/destroyed requests never publish; no fetch-all.
setDataSource¦Atomically replace native choices/records/inline DataSource config or instance/read/paged; validate before ownership change, cancel stale requests and dispose only old owned source.¦¦widget.setDataSource({dataSource:[{id:1,title:'An'}],dataTextField:'title',dataValueField:'id'});
refresh¦Repaint loaded choice projection with read:false or refreshMode:'repaint', no new read or dataBound. The default legacy call reloads current term/page and resolves missing IDs.¦reload¦await widget.refresh({read:false});`);
add('Functions',`mapChoices¦Map records via own-property paths to typed choices, optional disabled and group fields.¦¦const choices=mapChoices([{id:1,title:'An',region:'Nam'}],'title','id',undefined,'region');
validateChoicePage¦Validate exact page length and typed unique choices; return clones.¦¦const page=validateChoicePage({items:[],total:0},{term:'',offset:0,take:20,filter:'contains',ignoreCase:true});`);

// Alpha.13 revision-checked remote choice range.
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceRangeOptions','ChoiceRangeState');
add('ChoiceQuery',`revision¦Optional snapshot token, supplied on subsequent logical scroll requests.`);
add('ChoicePageResult',`revision¦Required for paged.scroll, must match established snapshot.`);
add('ChoicePageOptions',`scroll¦Enable continuous remote logical scrolling; boolean or range config.¦false¦scroll:{itemHeight:40,maxPages:6,maxInFlight:2}`);
add('ChoiceRangeOptions',`itemHeight¦Fixed logical row height 24–120.¦40¦itemHeight:40
maxHeight¦List viewport cap 80–640.¦280¦maxHeight:240
overscan¦Extra rows before/after viewport 0–20.¦4¦overscan:4
maxPages¦Cache page limit 2–12.¦6¦maxPages:6
maxInFlight¦Concurrent request limit 1–4.¦2¦maxInFlight:2
maxRows¦Logical height bound at 16m pixels.¦floor(16000000/itemHeight)¦maxRows:100000
requestTimeout¦Timeout milliseconds 100–120000.¦15000¦requestTimeout:5000`);
add('ChoiceRangeState',`term¦Accepted query.
total¦Verified total or null.
revision¦Verified snapshot or null.
first¦Overscan start, zero-based.
end¦Overscan end exclusive.
cachedPages¦Pages currently cached.
inFlight¦Active logical range requests.
loading¦Missing or pending range.
settled¦Current visible/overscan range verified.
error¦Failure message or null.`);
add('ChoiceWidget',`getRangeState¦Verified logical scroll state; only with paged.scroll.¦¦console.log(widget.getRangeState());
scrollToIndex¦Request logical zero-based position in an open settled baseline.¦¦widget.scrollToIndex(50000);`);

// Alpha.14 selected index mapping and choice control options.
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceLocateResult','ChoiceContent','ChoiceTemplate','ChoiceMessages','ChoiceBulkEvent','ChoiceSelectingEvent');
specs.find(c=>c.id==='multiselect').types.push('ChoiceSelectAllChangeEvent');
add('ChoicePageOptions',`locateValue¦Selected ID to logical index; same revision required and loaded row verified.¦¦locateValue:async(value,q,s)=>({index:null,revision:q.revision})
autoLocate¦Locate dropdown/multi selected ID when popup opens, only under empty term.¦true with locateValue¦autoLocate:false`);
add('ChoiceLocateResult',`index¦Logical zero-based index or null if not present.
revision¦Same revision as query.`);
add('ChoiceRangeState',`locating¦Selected-index mapping/verification pending.`);
add('ChoiceOptions',`autoBind¦Explicit eager bind on init; open refreshes by default or reuses a verified first view with openMode reuse.¦false¦autoBind:true
openMode¦Refresh default or explicit reuse of verified unfiltered first page/range; eager pending range without locator continues, settled first revisioned viewport retained; filtered/far/pending/error on close invalidates.¦refresh¦openMode:"reuse"
clearButton¦Show clear action for nonempty selection.¦false¦clearButton:true
downArrow¦Show arrow; input click opens if hidden.¦true¦downArrow:false
inputMode¦Native keyboard mode.¦¦inputMode:'search'
size¦Widget small/medium/large.¦¦size:'large'
rounded¦Control corner radius.¦¦rounded:'large'
fillMode¦Solid/outline/flat.¦¦fillMode:'outline'
messages¦Native label overrides.¦¦messages:{noData:'Nothing'}
headerTemplate¦Static literal text or cloned Node; an initialized widget-bound, no-model fresh detached DOM factory mounts once on accepted open and retains native listeners through portal/adaptive relocation and bounded list repaint. No raw HTML-string evaluation (partial migration).¦¦headerTemplate(){const b=document.createElement('button');b.type='button';b.textContent='Xóa lựa chọn';b.addEventListener('click',()=>this.clear());return b;}
footerTemplate¦Safe literal Node/text or reactive callback with actual instance, source, term, status, verified total or null, and loaded count; no HTML evaluator.¦¦footerTemplate:({total,status})=>status==='ready'?'Tìm thấy '+total+' mục':'Đang tìm…'
noDataTemplate¦Safe empty content.¦¦noDataTemplate:'No results'
template¦Projected Choice renderer returning Node/text or explicit HTML result; direct literal, inert Node, safe HTML or raw data item descriptor.¦¦template:item=>item.label
itemTemplate¦Alternative name, exclusive with template; direct literal, inert Node, safe HTML or raw data item descriptor.¦¦itemTemplate:item=>item.label`);
add('MultiSelectOptions',`autoClose¦Close after successful list select/deselect.¦false¦autoClose:true
tagTemplate¦Selected Choice Node/text renderer, direct HTML/raw per-item or explicit single summary descriptor with verified totals and dataItems.¦¦tagTemplate:item=>item.label
onDeselect¦Cancellable explicit deselect callback.¦¦onDeselect:item=>item.value!==1
checkboxes¦Show native checkmark in options.¦false¦checkboxes:true
selectAll¦Show sticky native bulk header, checked/mixed state with checkboxes; default loaded scope, opt-in verified source scope.¦false¦selectAll:true
selectAllScope¦Source selects all eligible complete local (100k) or revision-proven bounded remote page/range items despite filtering; verified first-binding reuse retains proof; loaded default preserved.¦loaded¦selectAllScope:"source"
selectAllChange¦Canonical cancellable header activation before default selection; sender and this are the MultiSelect, checked, explicit loaded/source scope and eligible count, default availability.¦¦selectAllChange(e){if(!e.defaultAvailable)e.preventDefault()}
onSelectAllChange¦Legacy post-commit loaded scope bulk event; direct selectAllLoaded also emits this, not the pre-event.¦¦onSelectAllChange:e=>console.log(e.ids)`);
add('ChoiceMessages',`noData¦Empty message.
loading¦Loading message.
retry¦Retry button.
clear¦Clear action label.
open¦Open action label.
remove¦Prefix for chip removal.
pagePrev¦Previous page button.
pageNext¦Next page button.
selectAll¦Custom select header label; eligible count and source availability appended.`);
add('ChoiceSelectAllChangeEvent',`sender¦Actual MultiSelect instance.
checked¦Requested next checked state before mutation.
scope¦Loaded or complete source; no implicit fetch-all.
loadedCount¦Number of eligible loaded items.
selectedCount¦Number of eligible loaded items already selected.
defaultAvailable¦Whether bounded default operation is allowed.
defaultPrevented¦Whether default action was vetoed.
preventDefault¦Cancel default selection; custom setValue remains available.`);
add('ChoiceBulkEvent',`selected¦True for select, false for deselect.
ids¦Changed typed IDs.
loadedCount¦Eligible loaded options count.`);
add('ChoiceWidget',`dataSource¦Actual bound native source, widget-owned for inline config or caller-owned for supplied instance; undefined for historical raw arrays/callbacks.
locateSelected¦Locate verified selected ID in open logical empty query, no value change.¦¦await widget.locateSelected();
clear¦Explicit clear action, respects readonly and multi veto.¦¦widget.clear();
deselect¦Multi selected ID removal with veto.¦¦widget.deselect(1);
selectAllLoaded¦Select/deselect eligible currently loaded choices, never whole remote dataset.¦¦widget.selectAllLoaded(true);
selectAllSource¦Select/deselect eligible complete local or verified bounded remote page/range source; no implicit read.¦¦widget.selectAllSource(true);`);

// Alpha.15 cascading native choices and raw local metadata.
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceCascadeFilter','ChoiceCascadeEvent');
add('ChoiceOptions',`cascadeFrom¦Native single-valued parent widget, not a selector string.¦¦cascadeFrom:parentWidget
cascadeFromField¦Own-property relation path and remote scope field.¦parent dataValueField or value¦cascadeFromField:'groupId'
cascadeFromParentField¦Optional retained raw local parent property path.¦¦cascadeFromParentField:'region.key'
cascadeOnCustomValue¦Parent custom text acceptance, child may explicitly override.¦false¦cascadeOnCustomValue:true
onCascade¦Typed bind/change/source/destroy event; no synthetic onChange.¦¦onCascade:e=>console.log(e.parentValue)
retainRecords¦Explicit detached raw mapped records for local and verified native remote DataSource getRecord; bounded accepted pages/ranges and selected resolver only.¦false¦retainRecords:true`);
add('ChoiceSourceOptions',`retainRecords¦Explicitly retain detached local or verified remote native records; stale scope and eviction guarded.¦false¦retainRecords:true`);
add('ChoiceQuery',`cascade¦Optional scoped typed parent relation descriptor.`);
add('ChoiceCascadeFilter',`field¦Own-property relation path.
value¦Typed parent scalar string/number.`);
add('ChoiceCascadeEvent',`field¦Configured relation field.
parentValue¦Current typed parent key or null.
reason¦bind/change/destroy/source.`);
add('ChoiceWidget',`subscribeValue¦Listen to actual value/metadata updates even silent setValue; unsubscribe.¦¦const off=widget.subscribeValue(v=>console.log(v));off();
getRecord¦Detached retained local or verified remote native record by typed ID or selected row; no implicit read.¦¦console.log(widget.getRecord());
getCascadeFilter¦Current typed relation descriptor or null.¦¦console.log(widget.getCascadeFilter());`);

// Alpha.16: shared native DataSource choices; no shared Grid query mutation.
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceDataSourcePaging');
add('ChoiceOptions',`dataSourcePaging¦Bounded remote DataSource adapter options, captured base scope.¦pageSize 50¦dataSourcePaging:{pageSize:20,scroll:true}`);
add('ChoiceSourceOptions',`dataSourcePaging¦Adapter page size, optional scroll and index mapper. Only remote DataSource.¦¦dataSourcePaging:{pageSize:20}`);
add('ChoiceDataSourcePaging',`pageSize¦Maximum rows per read: 1–200.¦50¦pageSize:20
scroll¦Revision-checked logical scrolling.¦false¦scroll:{maxPages:4}
locateValue¦Optional index mapping callback; same revision as adapter queries.¦¦locateValue:async(value,q,s)=>({index:null,revision:q.revision})
autoLocate¦Locate chosen ID on open when mapper exists.¦true¦autoLocate:false`);
add('ChoiceWidget',`getDataSource¦Bound native DataSource instance (caller owns it), or undefined for array/provider.¦¦console.log(widget.getDataSource());`);

// Alpha.17: persisted native Grid view state and cancellable UI query events.
specs.find(c=>c.id==='grid').types.push('GridState','GridStateValue','GridStateFilter','GridStateGroupPath','GridRestoreOptions','GridStateResult','GridSortEvent','GridGroupEvent','GridPageEvent');
add('GridOptions',`onSort¦Before user sort, typed cloned previous/next descriptors; false or preventDefault veto.¦¦onSort:e=>{if(e.sort.length>2)e.preventDefault()}
onGroup¦Before user group add/remove, typed cloned previous/next group descriptors.¦¦onGroup:e=>{if(e.group.length>2)e.preventDefault()}
onPage¦Before user pager index/size change, prev/next and preventDefault.¦¦onPage:e=>{if(e.page>100)e.preventDefault()}`);
add('Grid',`getState¦Versioned safe JSON view: query/filter/search, column layout, row heights/pins, selected IDs/cells, conventional collapsed group paths, page detail IDs and scroll.¦¦const view=grid.getState();
restoreState¦Validate all settings first; apply single query; explicit allowSharedQuery for external DataSource.¦¦await grid.restoreState(grid.getState(),{allowSharedQuery:true});
getOptions¦Safe view-state migration alias, not executable full config.¦¦const state=grid.getOptions();
setOptions¦Validated safe view restore alias, including initial autoBind:false ordinary nonvirtual state before first read; no default-query fallback. Not arbitrary runtime option mutation.¦¦await grid.setOptions(savedState,{allowSharedQuery:true});¦Deferred virtual/logical group paging remain unsupported; failed initial remote read leaves deferred view and explicit retry.
saveState¦Explicit opt-in Storage. Contains filters and selected IDs, no source data/credentials.¦¦grid.saveState('orders-view');
loadState¦Restore from storage; null if missing, result reports query failure and skipped IDs.¦¦await grid.loadState('orders-view',localStorage,{allowSharedQuery:true});`);
add('GridState',`version¦Schema version 1.
layout¦Column order, width, hidden, pin.
query¦Independent pagination, sort/group/aggregate descriptors.
baseFilter¦Encoded external base filter.
columnFilters¦Typed per-column filter and optional distinct selected values.
search¦Accepted search term.
selection¦Typed row IDs.
cells¦Selected cell coordinates.
rowHeights¦Per-ID row height.
rowPins¦Loaded page pin requests.
expandedDetails¦Optional version-1 typed current-page detail IDs; content is not serialized.
collapsedGroups¦Optional version-1 nested conventional group paths; unsupported for server logical group virtualization and group paging.
scrollIndex¦Virtual logical anchor.
scrollLeft¦Horizontal offset.`);
add('GridRestoreOptions',`allowSharedQuery¦Must opt in to modifying a caller-owned DataSource.¦false¦allowSharedQuery:true`);
add('GridStateResult',`snapshot¦DataSource snapshot after restore; may be unsettled in remote virtual mode.
queryApplied¦Accepted query; no claim of verified virtual windows.
skippedPins¦IDs no longer loaded or cannot pin.
skippedCells¦Number of saved cells no longer loaded.
skippedDetails¦Saved detail IDs not on the restored page.
skippedGroups¦Saved conventional group paths no longer on the restored page.`);
add('GridSortEvent',`sort¦Proposed cloned descriptors.
previous¦Previous cloned sort descriptors.
preventDefault¦Veto synchronously before query.`);
add('GridGroupEvent',`group¦Proposed cloned group descriptors.
previous¦Previous cloned group descriptors.
preventDefault¦Veto synchronously before query.`);
add('GridPageEvent',`page¦Proposed 1-based page.
pageSize¦Proposed size.
previousPage¦Previous 1-based page.
previousPageSize¦Previous page size.
preventDefault¦Veto synchronously before query.`);

// Alpha.18: native editing lifecycle and actual validated saveRow.
specs.find(c=>c.id==='grid').types.push('GridEditMode','GridEditorEvent','GridEditorIntent','GridCellCloseEvent','GridRemoveEvent','GridSaveChangesEvent');
add('GridOptions',`onBeforeEdit¦Cancellable intent before popup/inline/incell UI mounts, cloned initial row.¦¦onBeforeEdit:e=>{if(e.row.id===1)e.preventDefault()}
onEdit¦Notification after editor is mounted, native container and cloned row.¦¦onEdit:e=>console.log(e.fields)
onSave¦Cancellable after UI validation before DataSource mutation; no success implied.¦¦onSave:e=>{if(e.row.amount<0)return false}
onCancel¦Cancellable explicit cancel (button, Escape, API); no event on destruction.¦¦onCancel:e=>console.log(e.fields)
onCellClose¦Incell only: explicit cancel or successful stage/commit, before teardown.¦¦onCellClose:e=>console.log(e.type,e.phase)
onRemove¦Confirmed remove, before mutation, veto supported.¦¦onRemove:e=>{if(e.id===1)e.preventDefault()}
onSaveChanges¦Batch save intent, including exact uncertain retry, veto keeps drafts.¦¦onSaveChanges:e=>console.log(e.dirtyIds)`);
add('Grid',`saveRow¦Run active editor save with UI validation and veto. Boolean result means staged or confirmed mutation, not remote batch commit.¦¦const saved=await grid.saveRow();`);
add('GridEditorEvent',`mode¦popup/inline/incell.
isNew¦Creating a record.
row¦Cloned initial or proposed row, not a mutable model.
previous¦Cloned original row or null.
fields¦Fields edited by session.
container¦Native editor host, absent before mount.`);
add('GridEditorIntent',`preventDefault¦Synchronous veto; keeps active editor if already mounted.`);
add('GridCellCloseEvent',`type¦save or cancel.
phase¦staged, committed, or discarded; staged not server receipt.`);
add('GridRemoveEvent',`row¦Cloned row.
id¦Stable typed ID.
preventDefault¦Cancel confirmed removal before mutation.`);
add('GridSaveChangesEvent',`dirtyIds¦Cloned unique pending batch IDs.
retry¦True for uncertain transaction replay.
preventDefault¦Veto sync without discarding pending drafts.`);

// Alpha.19: interaction and verified binding lifecycle.
specs.find(c=>c.id==='grid').types.push('GridInteractionSource','GridChangingEvent','GridSelectionChangeEvent','GridNavigateEvent','GridKeyEvent','GridBindingEvent','GridBoundEvent');
add('GridOptions',`autoBind¦Default true; false defers local/remote/virtual binding until explicit read or refresh.¦true¦autoBind:false
onChanging¦Cancellable user row/cell selection, prior and proposed typed values; pointer/keyboard/drag.¦¦onChanging:e=>{if(e.kind==='row'&&e.selection.includes(1))e.preventDefault()}
onChange¦Committed user selection after native DOM paint; sender, current/prior typed values, actual rendered selected nodes, optional bounded cell aggregates. No programmatic, veto or no-op events.¦¦onChange:e=>console.log(e.sender.select(),e.cellAggregates)
onNavigate¦Actual user focus movement to rendered row/cell; native element and typed ID.¦¦onNavigate:e=>console.log(e.id,e.field)
onKeyDown¦Cancellable native key before internal body navigation or F2; ignores editors/nested controls.¦¦onKeyDown:e=>{if(e.key==='ArrowDown')return false}
onDataBinding¦Cancellable verified page or actual remote virtual render range before display; event.window has detached entries and complete flag. False/preventDefault suspends grid.¦¦onDataBinding:e=>{if(e.window&&!e.window.complete)e.preventDefault()}
onDataBound¦After accepted actual render; remote virtual event.window includes logical range, recordTotal, entries and complete flag; renderedRows counts actual record TRs.¦¦onDataBound:e=>console.log(e.renderedRows,e.window?.recordTotal??e.snapshot.total)`);
add('Grid',`isBindingDeferred¦Whether autoBind:false is waiting for first explicit load.¦¦console.log(grid.isBindingDeferred());
isBindingPaused¦Whether latest accepted source is hidden by binding veto.¦¦console.log(grid.isBindingPaused());
resumeBinding¦Re-evaluate latest accepted snapshot without new network request.¦¦grid.resumeBinding();`);
add('GridSelectionChangeEvent',`kind¦row or cell discriminant.
previous¦Detached previous typed IDs or cells.
selection¦Detached committed typed IDs or cells.
source¦pointer, keyboard or drag.
target¦Typed user target.
sender¦Actual emitting Grid instance.
elements¦Current painted native TR or TD nodes only.
cellAggregates¦Optional calculated selection aggregate values when configured.
selectionSummary¦Optional completeness and unloaded count for bounded selection aggregation.`);
add('GridNavigateEvent',`id¦Stable typed record ID.
field¦Rendered cell field or null for row focus.
index¦Current rendered logical row index.
source¦pointer, keyboard, or drag.
element¦Actual current native DOM row/cell.`);
add('GridKeyEvent',`key¦Native key value.
code¦Physical keyboard code.
shiftKey¦Shift modifier.
ctrlKey¦Ctrl modifier.
altKey¦Alt modifier.
metaKey¦Meta modifier.
repeat¦Native keyboard repeat flag.
originalEvent¦Native KeyboardEvent.
preventDefault¦Synchronous veto before Grid handles key.`);
add('GridBindingEvent',`snapshot¦Cloned verified source snapshot.
preventDefault¦Suspend presentation without rolling back source.`);
add('GridBoundEvent',`snapshot¦Cloned accepted snapshot.
renderedRows¦Rendered record row count, not total.
empty¦Verified total equals zero.`);

// Alpha.20 strict date options.
for(const c of specs.filter(v=>v.id==='datepicker'||v.id==='datetimepicker'))c.types.push('DateTimeFormat','CalendarView','CalendarCell','CalendarWeek','DateMessages','DateInputMessages','CalendarTemplates');
Object.assign(typeDesc,{
 DateTimeFormat:'HH:mm, HH:mm:ss, hh:mm tt, hh:mm:ss tt, h:mm tt, h:mm:ss tt. AM/PM ASCII; giờ địa phương; giữ epoch-ms khi không đổi giá trị hiển thị.',
 CalendarView:'month (ngày), year (tháng), decade (năm), century (thập kỷ).',
 CalendarCell:'Typed day context, cloned date, selected/disabled/special and inMonth.',
 CalendarWeek:'ISO week number and start of displayed row.',
 DateMessages:'Literal native calendar, error, time and week-column accessibility labels, plus detached dateInput segment messages including derived weekday and named month.',
 DateInputMessages:'Display-only empty segment labels and derived local weekday in supported fixed numeric masks; strict Date parser and committed value unchanged.',
 CalendarTemplates:'Calendar callbacks return plain text or cloned DOM Node.'
});
add('DateOptions',`
parseFormats¦Strict extra date pattern list (max 32 standalone / 6 Grid). Primary takes priority; conflicting fallback results rejected, canonical primary display. Named alternatives can paste into a numeric mask.¦[]¦parseFormats:['yyyy-MM-dd','d MMMM yyyy']
inputMode¦Native inputmode attribute.¦text¦inputMode:'numeric'
size¦Small, medium or large.¦theme default¦size:'large'
rounded¦none, small, medium, large, full.¦theme default¦rounded:'full'
fillMode¦solid, outline, flat.¦solid¦fillMode:'outline'
messages¦Native calendar/time/error labels plus localized empty dateInput segments and accessible weekColumnHeader. Numeric parsing unchanged.¦Vietnamese, legacy numeric mask¦messages:{dateInput:{day:'Ngày',month:'Tháng',year:'Năm'},weekColumnHeader:'Số tuần'}
weekNumber¦Display ISO week column; week calculated from Monday within each displayed row.¦false¦weekNumber:true
dates¦Special day markers, independent of enabled state.¦[]¦dates:[new Date(2028,1,29)]
month¦Templates content, empty, weekNumber return text or cloned Node.¦default native appearance¦month:{content:c=>String(c.value)}
footer¦Show/hide Today, literal text/cloned Node callback or 1–8 native plain-data date shortcut buttons; bounds and lifecycle preserved.¦true¦footer:{actions:[{label:'Tomorrow',days:1},{label:'Clear',clear:true}]}
start¦Initial calendar view, no selection event.¦month¦start:'decade'
depth¦Level at which click selects first allowed date in period. Must be <= start.¦month¦depth:'year'
ARIATemplate¦Return accessible label for day cells.¦formatted date¦ARIATemplate:d=>'Ngày '+formatDate(d)
onKeyDown¦Native date/time text input KeyboardEvent; false/preventDefault cancels internal key handling; IME ignored.¦¦onKeyDown:e=>{if(e.shiftKey&&e.key==='Enter')return false}
`);
add('DateTimeOptions',`
timeFormat¦Legacy HH:mm, hh:mm tt, h:mm tt and corresponding :ss variants remain. Bounded native custom local clock H/HH/h/hh/m/mm/s/ss/t/tt with quoted and escaped literals. Explicit combined format permits independent popup timeFormat; date-only format retains legacy coupling. Default minute display unchanged; precise Date hidden milliseconds preserved on no-op; minute list <=1440.¦HH:mm¦timeFormat:'HH:mm:ss'
startTime¦Inclusive lower daily local minute, ignores date portion; no overnight range.¦00:00¦startTime:new Date(2001,0,1,8,30)
endTime¦Inclusive upper daily local minute, ignores date portion; absolute min/max still apply.¦23:59¦endTime:new Date(2001,0,1,17)
`);

// Alpha.21 native NumericTextBox formats and state.
specs.find(c=>c.id==='numerictextbox').types.push('NumericFormat','NumericAdornment','NumericSpinEvent');
Object.assign(typeDesc,{
 NumericFormat:'Native n/f/c/p/e/E and bounded 0/#/decimal/group/%/currency/quoted/escaped/positive-negative-zero patterns. Display-only precision up to 100, raw Number precision unchanged.',
 NumericAdornment:'Shared InputAdornment for numeric fields; decorative by default, explicit DOM factory for interactive owned content.',
 NumericSpinEvent:'Actual changed user value, previous, direction and interaction source.'
});
add('NumericTextBoxOptions',`
format¦Native display-only standard n/f/c/p/e/E and bounded custom 0/#/decimal/group/%/currency/literal/sign sections. Exact decimal display rounding, explicit ISO currency and Intl locale. Never rewrites raw value/edit precision.¦locale number¦format:"#,##0.00;(#,##0.00);'0'"
currency¦ISO currency code required for c or active custom currency placeholder.¦¦currency:'VND'
factor¦Positive finite decimal edit scale, exact BigInt rational product/division and raw precision quantization. Raw/visual safe canonical Number required; bounds/step and blur format stay raw.¦1¦factor:2.5
round¦Half-away-from-zero or truncate toward zero.¦true¦round:false
restrictDecimals¦Block excessive cancellable localized typing at the caret; reject excess paste/IME at exact commit, preserving previous value.¦false¦restrictDecimals:true
autoAdjust¦Explicit opt-in clamp valid parsed values to representable bounds on user commit.¦false¦autoAdjust:true
inputMode¦Native inputmode attribute.¦numeric/decimal by edit precision¦inputMode:'decimal'
size¦small/medium/large.¦theme default¦size:'large'
rounded¦none/small/medium/large/full.¦theme default¦rounded:'full'
fillMode¦solid/outline/flat.¦solid¦fillMode:'outline'
spinners¦Display spinner buttons; spinner previous alias.¦true¦spinners:false
upArrowText¦Accessible up button name.¦Tăng giá trị¦upArrowText:'Increase'
downArrowText¦Accessible down button name.¦Giảm giá trị¦downArrowText:'Decrease'
selectOnFocus¦Select entire editable value at first focus.¦false¦selectOnFocus:true
prefixOptions¦Shared text/icon/decorative template or explicit interactive InputAdornment before input.¦¦prefixOptions:{icon:{name:'gear',variant:'duotone'},separator:false}
suffixOptions¦Shared InputAdornment after input; DOM actions or owned child through render(ctx).¦¦suffixOptions:{text:'kg',separator:false}
onSpin¦Actual user spin change; no synthetic programmatic event.¦¦onSpin:e=>console.log(e.value,e.direction)
onKeyDown¦Native input key veto before internal handling, skips IME.¦¦onKeyDown:e=>{if(e.key==='ArrowUp')return false}
`);
add('NumericTextBox',`
min¦Getter or atomic setter number/null. Reject current out-of-range.¦¦widget.min(0);
max¦Getter or atomic setter number/null. Reject current out-of-range.¦¦widget.max(100);
step¦Getter or setter of positive finite step, rejects step rounding to zero.¦¦widget.step(0.25);
focus¦Focus actual input.¦¦widget.focus();
readonly¦Alias setReadonly.¦true¦widget.readonly(true);
getOptions¦Copy configuration, clones affix payload; not a mutable internal options object.¦¦console.log(widget.getOptions());
`);
add('NumericAdornment',`text¦Plain text, never HTML.
template¦Plain text, cloned Node or callback returning either.
separator¦Show border separator.¦true`);
add('NumericSpinEvent',`previous¦Previously committed value or null.
value¦New committed value.
direction¦1 or -1.
source¦button or keyboard.`);

// Alpha.22 native popup geometry and animation.
for(const spec of specs.filter(c=>['datepicker','datetimepicker','dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))spec.types.push('PopupOptions','PopupAdjustSize','PopupPoint','PopupAnimation','PopupOpenEffects','PopupCloseEffects','PopupSlideDirection');
Object.assign(typeDesc,{PopupOptions:'Viewport-bounded dimensions, alternate native placement anchor, element boundary and per-axis fit/flip adjustment.',PopupAdjustSize:'Trailing edge margin on explicit fit axes only.',PopupPoint:'Vertical top/center/bottom and horizontal left/center/right.',PopupAnimation:'Independent native open/close fade, zoom and directional slide, respects reduced motion.'});
for(const name of ['DateOptions','ChoiceOptions'])add(name,`
popup¦Viewport-bounded width and maxHeight, origin and position.¦automatic¦popup:{width:300,maxHeight:260,origin:'bottom right',position:'top right'}¦No arbitrary appendTo or configurable collision.
animation¦Independent optional fade, zoom, directional slide or false.¦false¦animation:{open:{duration:120,effects:'fadeIn zoom:in'},close:{duration:80,effects:'fadeOut zoom:out'}}¦Reduced motion disables effects.
`);
add('ChoiceOptions',`autoWidth¦Fit loaded nonvirtual label content, no fetch-all; bounded by viewport.¦false¦autoWidth:true`);
add('PopupOptions',`anchor¦Alternate connected native same-document placement element or unique selector; widget retains focus and owner lifecycle.¦¦anchor:"#external-anchor"
viewport¦Optional native element client box intersected with window viewport; geometry only, ignored in adaptive sheets.¦¦viewport:"#panel"
adjustSize¦Trailing right/bottom fit-axis margin in CSS pixels; ignored on flip axes.¦¦adjustSize:{width:30,height:40}
appendTo¦Same-document native container or unique selector; portal retains owner theme and modal scope.¦¦appendTo:"#portal"
collision¦Explicit vertical/horizontal fit or flip; one token applies both axes.¦¦collision:"fit flip"
animation¦Nested native false or independent open/close phase effects; do not combine with top-level animation.¦¦animation:{open:{effects:"fadeIn zoom:in",duration:200}}
width¦Optional CSS pixel width.
maxHeight¦Optional CSS pixel height cap.
origin¦Attachment point on anchor.
position¦Attachment point on popup.`);
add('PopupAnimation',`open¦false or phase-appropriate fadeIn, zoom:in and slideIn effect list, duration 0–1000ms.
close¦false or phase-appropriate fadeOut, zoom:out and slideOut effect list, duration 0–1000ms.`);

// Alpha.23 adaptive native dialogs.
for(const c of specs.filter(c=>['datepicker','datetimepicker','dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('AdaptiveMode');
typeDesc.AdaptiveMode='none keeps anchored popup; auto uses native modal sheet below desktop breakpoint; always forces sheet at any width.';
for(const name of ['DateOptions','ChoiceOptions'])add(name,`
adaptiveMode¦Auto native bottom sheet on viewport <=768 CSS px; always forces sheet; none keeps anchor.¦none¦adaptiveMode:'auto'¦Requires native dialog; no arbitrary ActionSheet breakpoint configuration.
adaptiveTitle¦Plain text title and accessible name in adaptive dialog.¦input accessible name¦adaptiveTitle:'Chọn giá trị'
adaptiveSubtitle¦Plain text subtitle and accessible description.¦¦adaptiveSubtitle:'Chọn một mục'
`);

// Alpha.24 verified choice search behavior.
add('ChoiceOptions',`
enforceMinLength¦Explicit false allows empty term despite minLength; short nonempty terms are blocked; omitted preserves strict behavior.¦strict¦enforceMinLength:false
filterTitle¦Actual title and accessible search label with filtering enabled; independent popup input in filterPlacement popup, original inline input otherwise.¦¦filterTitle:'Tìm sản phẩm'
highlightFirst¦First enabled loaded row receives keyboard highlight without selection.¦false¦highlightFirst:true
suggest¦Text choice only, prefix completion and selected suffix; default preview or immediate opt-in commit.¦false¦suggest:true
suggestMode¦Preview default or commit first eligible verified prefix immediately; AutoComplete/ComboBox only.¦preview¦suggestMode:"commit"
onKeyDown¦Native key callback before widget logic; return false or preventDefault. Skips IME.¦¦onKeyDown:e=>{if(e.key==='ArrowDown')return false}
`);
add('ChoiceWidget',`suggest¦Preview text or explicit {commit:true} silent committed text; automatic policy via suggestMode. AutoComplete/ComboBox only.¦¦widget.suggest('Hà Nội');`);
add('ChoiceMessages',`minLength¦Message when the search term is below configured minimum.`);

// Alpha.25 choice adornments, summary and null/selected templates.
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceAdornment','ChoiceAdornmentIcon');
specs.find(c=>c.id==='dropdownlist').types.push('ChoiceOptionLabel','ChoiceOptionLabelContext','ChoiceOptionLabelTemplateContext','ChoiceOptionLabelTemplate','ChoiceValueTemplateContext','ChoiceValueTemplate','ChoicePresentationOptions','ChoiceDataPresentation');
specs.find(c=>c.id==='grid').types.push('GridChoiceInputOptions','ChoicePresentationOptions','ChoiceDataPresentation','ChoiceHtmlPresentation');
Object.assign(typeDesc,{ChoiceAdornment:'Shared InputAdornment for Choice fields; decorative by default, explicit interactive DOM factory.',ChoiceAdornmentIcon:'Native SVG icon names.',ChoiceOptionLabel:'String, legacy {label}, or bounded mapped plain record. The actual empty selection remains null.',ChoiceOptionLabelContext:'Detached configured label, canonical null value, metadata modelValue and model.',ChoiceOptionLabelTemplateContext:'Detached label context and option/value view, actual string or mapped data.',ChoiceOptionLabelTemplate:'Literal text, validated inert Node, explicit safe HTML, raw data descriptor or typed label callback.',ChoiceValueTemplateContext:'Actual committed value and kind; retained verified model, mapped label or actual primitive, unresolved data undefined.',ChoiceValueTemplate:'Literal text, validated inert Node, explicit safe HTML, raw data descriptor or projected callback with contextual model.',ChoicePresentationOptions:'Shared native safe option label and display templates, no source or value injection.',GridChoiceInputOptions:'Shared ChoicePresentationOptions for item/boolean editors and native boolean filters.'});
add('ChoiceOptions',`
prefixOptions¦Shared native InputAdornment before input; text/icon, legacy decorative clone or explicit interactive DOM factory.¦¦prefixOptions:{icon:'search'}
suffixOptions¦Shared native InputAdornment after input; optional owned child and lifecycle.¦¦suffixOptions:{text:'món',separator:false}
`);
add('ChoiceAdornment',`text¦Plain text; no HTML.
icon¦Original known SVG icon name.
template¦Text/Node or callback of text/Node. Cloned decorative content.
separator¦Border between adornment and input.¦true`);
add('MultiSelectOptions',`
summarizeAfter¦0–10000 or null; first N chips plus overflow count, expandable.¦null¦summarizeAfter:2
tagMode¦Single count or multiple individual tags; explicit single tag presentation supports custom selected data/totals.¦multiple¦tagMode:'single'
`);
add('DropDownListOptions',`
optionLabel¦String, legacy label, or bounded mapped model; fixed actual null independent of modelValue and data indices.¦¦optionLabel:{label:'Chưa chọn',value:0}
optionLabelMode¦Explicit whenData only shows label in verified nonempty views and exposes detached selected label model with dataItem record:true. Legacy always default.¦always¦optionLabelMode:'whenData'
optionLabelTemplate¦Literal text, validated inert Node or typed label context callback with view and detached model; explicit HTML/raw string or mapped label data.¦¦optionLabelTemplate:c=>c.label
valueTemplate¦Literal text/validated inert Node or projected Choice plus kind/value/model callback; direct HTML/raw exact verified data item, mapped empty label actual null.¦¦valueTemplate:(item,c)=>c.kind==='optionLabel'?item.label:item.label
`);

add('ChoiceWidget',`getOptionLabel¦Detached configured option-label context; undefined without it. Native whenData mode exposes a detached model through dataItem record:true, not a business ID.¦¦widget.getOptionLabel();`);
add('ChoiceOptionLabelContext',`label¦Display label.
value¦Actual null empty selection.
modelValue¦Mapped label's model value as display metadata only.
model¦Detached bounded model or null.`);
add('ChoiceOptionLabelTemplateContext',`view¦Option row or closed value; model and null selection from ChoiceOptionLabelContext.
data¦Actual detached string or mapped option label model.`);
add('ChoiceValueTemplateContext',`kind¦item, optionLabel or unresolved.
value¦Actual committed typed ID or null.
model¦Detached retained local model, configured label model or null.`);
add('ChoicePresentationOptions',`optionLabel¦Bounded label or mapped model.
optionLabelTemplate¦Literal text/validated inert DOM or typed label callback.
valueTemplate¦Literal text/validated inert DOM or projected Choice and context callback.
dataTextField¦Mapped model text own-property path.
dataValueField¦Mapped model metadata value own-property path.`);
add('GridColumn',`choiceEditor¦Detached native label/value presentation preset for items or boolean editor; Grid owns field value and validation.¦undefined¦choiceEditor:{optionLabel:{label:'Chưa chọn',value:''}}
choiceFilter¦Native boolean row/menu only; mapped null label clears a single condition, false stays boolean false.¦undefined¦choiceFilter:{optionLabel:{label:'Tất cả',value:'false'}}`);
add('GridChoiceInputOptions',`optionLabel¦Bounded label or mapped model.
optionLabelTemplate¦Safe native label context.
valueTemplate¦Safe native value context.
dataTextField¦Mapped label model text field.
dataValueField¦Mapped label model metadata field.`);

// Alpha.26 typed choice grouping, without inserting virtual rows.
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceGroupValue','ChoiceGroupTemplate','ChoiceHtmlPresentation','ChoiceGroupTemplateContext');
Object.assign(typeDesc,{ChoiceGroupValue:'string, finite number or null; typed grouping key.',ChoiceGroupTemplate:'Safe text/Node or callback of typed group value; direct explicit HTML presentation slot and callback result supported.',ChoiceHtmlPresentation:'Explicit bounded structural HTML with own scalar interpolation; bare strings remain literal.',ChoiceGroupTemplateContext:'Frozen detached scalar group label and presentation kind.'});
add('ChoiceOptions',`
dataGroupField¦Own-property path to group value; native local or remote DataSource projection.¦¦dataGroupField:'region'
groupTemplate¦Group header, or inline boundary marker in fixed-height virtual list. Native direct explicit HTML presentation or callback of the scalar group value/context.¦group value¦groupTemplate:g=>String(g)
fixedGroupTemplate¦Fixed header updates to first visible loaded data item group, no stale header.¦group value¦fixedGroupTemplate:g=>'Đang xem: '+g
`);
add('Choice',`group¦Optional typed string, finite number, or null; undefined has no group.`);

// Alpha.27 initial index/text and separate native model projection.
for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceBindingValue','ChoiceRecordBindingValue');
specs.find(c=>c.id==='combobox').option.push('ComboBoxOptions');
typeDesc.ChoiceBindingValue='Typed primitive(s), verified projected Choice(s), null, or undefined until verified; not Kendo MVVM.';
typeDesc.ChoiceRecordBindingValue='Explicit native primitive or detached full retained raw records; AutoComplete primitive is text, ComboBox and Dropdown typed ID; ordered all-or-none multi-selection, null or undefined until verified.';
add('ChoiceOptions',`valuePrimitive¦Native model projection via bindingValue: primitive IDs or projected Choice. Explicit {record:true} uses actual AutoComplete text and verified whole retained raw records.¦true¦valuePrimitive:false`);
add('DropDownListOptions',`
indexMode¦Native data index default or dropdown position including optionLabel and default first selection.¦data¦indexMode:"dropdown"
verifyInitialValue¦Enable authoritative typed initial value; await whenInitialSelection.¦false¦verifyInitialValue:true
index¦Explicit initial index; local grouped, bounded callback, targeted page or verified range. Label included only in dropdown mode. Eager shares first proof.¦none (data), 0 (dropdown)¦index:1
text¦Temporary display fallback for unresolved typed value; replaced by verified label.¦¦text:'Đang xác minh'
`);
add('ComboBoxOptions',`
index¦Zero-based initial item; default -1. Local grouped, bounded callback, ordinary page or verified range; explicit value wins, eager first bind shares initial proof.¦-1¦index:1
text¦Initial text if no explicit value.¦¦text:'Món tự nhập'
syncValueAndText¦True custom text is primitive binding; false binding null, text value unchanged.¦true¦syncValueAndText:false
`);
add('ChoiceWidget',`
whenInitialSelection¦Promise<boolean> for verified initial index outcome; local/lookup/page/range, false if absent/stale/invalid, timeout or canceled. Eager binding sees verified selection.¦¦await widget.whenInitialSelection();
bindingValue¦Explicit native model projection independent of value(); {record:true} returns whole verified retained raw model instead of projected Choice.¦¦console.log(widget.bindingValue());
subscribeBinding¦Subscribe to actual binding projection; {record:true} listens to detached raw model changes including non-label fields; returns unsubscribe.¦¦const stop=widget.subscribeBinding(v=>console.log(v));stop();
`);

// Alpha.28 literal token completion with primitive binding.
specs.find(c=>c.id==='autocomplete').option.push('AutoCompleteOptions');
add('AutoCompleteOptions',`separator¦Literal delimiter string or array; first canonical, active token only; binding stays a string.¦''¦separator:[', ','; ']`);

// Alpha.29 native Grid DOM fields and guarded pager controller.
specs.find(c=>c.id==='grid').types.push('GridPager');
typeDesc.GridPager='Stable native controller for paged Grid; methods use the actual Grid query path.';
add('Grid',`content¦Native scroll container, stable for grid lifetime.¦¦console.log(grid.content.scrollLeft);
footer¦Actual table footer containing aggregate summaries; empty when none.¦¦console.log(grid.footer.textContent);
pager¦Native pager controller, undefined for disabled/virtual modes.¦¦console.log(grid.pager?.page());`);
add('GridPager',`element¦Actual pager container.
page¦Get current page; with argument navigate through the Grid query path (onPage veto).¦¦await grid.pager?.page(2);
pageSize¦Get rows per page; argument sets new size and resets first page.¦¦await grid.pager?.pageSize(50);
totalPages¦Page count, minimum 1 for empty state.¦¦console.log(grid.pager?.totalPages());
refresh¦Reload the settled page without changing query.¦¦await grid.pager?.refresh();`);

// Alpha.30 optional date segment input, correction and autofill.
add('DateOptions',`dateInput¦Optional native segment mask for all supported Gregorian date patterns including named months and quoted literals; default strict plain input.¦false¦dateInput:true
autoCorrectParts¦When dateInput enabled, correct numeric calendar segments to valid range; false rejects.¦true with dateInput¦autoCorrectParts:false
autoAdjust¦When dateInput enabled, clamp valid date to absolute min/max; disabled dates and daily time bounds still apply.¦true with dateInput¦autoAdjust:false
autoFill¦DatePicker only: fill wholly missing date portions from local today on blur.¦false¦autoFill:true`);

// Alpha.31 native calendar variants and exact minute list.
for(const c of specs.filter(c=>c.id==='datepicker'||c.id==='datetimepicker'))c.types.push('DateComponentType');
specs.find(c=>c.id==='datetimepicker').types.push('DateInterval','DateTimeFormatMode');
typeDesc.DateComponentType='classic (default) or original modern calendar and date/time panel.';
typeDesc.DateInterval='Modern hour/minute/second cadence with bounded dependent lanes for actual second selection.';
add('DateOptions',`componentType¦Classic calendar or original modern selected-date banner, transitions and time tabs.¦classic¦componentType:'modern'`);
add('DateTimeOptions',`interval¦Actual native cadence: classic numeric minutes; modern hour/minute/second object, bounded dependent lanes, zero/omitted uses displayed units.¦30 classic / 0 modern¦interval:{hour:2,minute:10,second:15}`);
add('DateInterval',`hour¦Hour cadence 0–23; 0 or absent means all hours.¦1¦hour:2
minute¦Minute cadence 0–59; 0 or absent means every minute.¦1¦minute:15
second¦Second cadence 0–59. Positive step shows seconds lanes; zero/absent uses dense seconds with seconds display, otherwise minute mode.¦0¦second:15`);

// Alpha.32 exact opt-in grid number editor and resize handle.
specs.find(c=>c.id==='grid').types.push('GridNumericEditorOptions');
typeDesc.GridNumericEditorOptions='Declarative NumericTextBox subset for number columns; exact original value preflight.';
add('GridOptions',`columnResizeHandleWidth¦Actual pointer/keyboard handle width in px, integer 2–32; native default 9.¦9¦columnResizeHandleWidth:18`);
add('GridColumn',`numericEditor¦Opt-in native locale-aware numeric widget, rejects existing values not representable exactly. Omit to retain raw number input.¦undefined¦numericEditor:{decimals:2,culture:'vi-VN',restrictDecimals:true}`);

// Alpha.33 replace actual Grid binding and source ownership safely.
specs.find(c=>c.id==='grid').types.push('GridSourceOptions');
typeDesc.GridSourceOptions='Source-switch policy: autoBind and explicit grouped virtual reader.';
add('Grid',`setDataSource¦Replace native DataSource / local array / config, preserve columns, reset row identity state, reject unsaved editor/draft. Returns false if superseded/destroyed or initial paged remote read fails.¦¦await grid.setDataSource([{id:1,name:'Nguồn mới'}]);`);
add('GridSourceOptions',`autoBind¦Override initial autoBind behavior for the replacement.¦Grid initial autoBind¦autoBind:false
groupedRead¦Explicit new grouped virtual provider; old provider not carried over automatically.¦undefined`);

// Alpha.34 native export lifecycle.
specs.find(c=>c.id==='grid').types.push('GridCsvOptions','GridCsvExportEvent','GridReportExportEvent');
typeDesc.GridCsvOptions='Per-invocation CSV override: verified page/window, local all, selection or opt-in bounded remote all; override nested formatting and limits without changing Grid config.';
typeDesc.GridCsvExportEvent='Synchronous mutable CSV payload and cancellable download.';
typeDesc.GridReportExportEvent='Optional Reports event payload; native typed model, not Kendo workbook/drawing.';
add('Grid',`saveAsCSV¦Download customized CSV, or return string when download:false; null on veto.¦¦await grid.saveAsCSV({fileName:'orders.csv',download:false});`);
add('GridOptions',`onCsvExport¦Synchronous mutable csv/fileName and cancel via preventDefault or false.¦¦onCsvExport:e=>{e.fileName='orders.csv'}
onExcelExport¦Optional report event with detached rows/columns/options, veto download only.¦¦onExcelExport:e=>{e.options.sheetName='Orders'}
onPdfExport¦Optional report event with detached rows/columns/options; no Drawing Group progress.¦¦onPdfExport:e=>{e.options.orientation='landscape'}`);
add('GridCsvOptions',`scope¦Page, local all, explicitly bounded remote all, or loaded selection; explicit scope wins allPages.¦legacy save all local/page remote¦scope:'page'
delimiter¦One printable character or tab except quote/newline/control; all values quoted.¦comma¦delimiter:';'
sanitizeFormulas¦Escape formula-shaped strings.¦true¦sanitizeFormulas:true
fileName¦Valid basename, .csv added if absent.¦xom-ui.csv¦fileName:'orders.csv'
download¦False returns customized string without download.¦true¦download:false`);

// Alpha.35 selection aggregates and independent highlight.
specs.find(c=>c.id==='grid').types.push('GridSelectionAggregateName','GridSelectionAggregateValues','GridSelectionSummary');
typeDesc.GridSelectionSummary='Detached typed current-page aggregate summary with explicit incomplete selection warning.';
typeDesc.GridSelectionAggregateName='Eight supported numeric, boolean, date and cell-count metrics.';
typeDesc.GridSelectionAggregateValues='Optional metric subset; null means no matching data type or overflow.';
add('Grid',`highlight¦Get current rendered highlighted rows/cells or replace annotations with native owned DOM elements. Independent from selection.¦¦grid.highlight(grid.items()[0]);
clearHighlight¦Clear all row/cell annotations including off-screen marks.¦¦grid.clearHighlight();
getSelectionAggregates¦Detached aggregate values and explicit completeness/unloaded rows; only verified loaded page.¦¦console.log(grid.getSelectionAggregates());`);
add('GridOptions',`cellAggregates¦Enable all eight selection metrics or an explicit subset for nonvirtual row/cell selection.¦false¦cellAggregates:['count','sum','average']
statusBarTemplate¦Render native literal text or detached Node from typed selection summary.¦Default metrics if enabled¦statusBarTemplate:e=>'Tổng: '+e.aggregates.sum`);
add('GridSelectionSummary',`aggregates¦Typed requested metric results.¦¦
complete¦False if selection includes unloaded IDs or unverified page.¦¦
unloadedRows¦Number of selected IDs not present in verified current page.¦¦`);

// Alpha.36 native context menu.
specs.find(c=>c.id==='grid').types.push('GridContextCommand','GridContextTarget','GridContextItemBase','GridContextCommandHandler','GridContextCustomItem','GridContextNamedItem','GridContextSubmenu','GridContextMenuItem','GridContextMenuEvent','GridContextMenuSelectEvent','GridContextMenuOptions');
typeDesc.GridContextMenuOptions='Native head/body/group chips, recursive submenus, named scoped commands and cancellable per-panel lifecycle; actual touch hold and adaptive modal drill. Explicit copy headers, optional report and local reorder guards.';
typeDesc.GridContextItemBase='Common name, literal text, safe native SVG icon and optional synchronous disabled policy.';
typeDesc.GridContextNamedItem='Alias to a built-in or an explicitly registered per-Grid command; text, icon and disabled policy; no action or items on alias.';
typeDesc.GridContextCommandHandler='Per-Grid callback receives detached current target and actual native Grid as this. No global executable registry.';
typeDesc.GridContextSubmenu='Bounded named literal-text submenu branch with items and optional disabled policy; mutually exclusive with action. Unique command names, max depth four and 100 items per area.';
typeDesc.GridContextTarget='Detached row and typed ID/field or group index/descriptor, owned DOM target and optional detached parent menuPath.';
typeDesc.GridContextCommand='Supported native built-in identifiers including copySelectionNoHeaders/copySelectionWithHeaders, local reorderRow, registered exportExcel/exportPDF, group move, pinRowTop/pinRowBottom/unpinRow and prior tools.';
typeDesc.GridContextCustomItem='Literal text, callback and optional disabled predicate.';
add('Grid',`openContextMenu¦Open configured native context menu on owned header/row/cell or opt-in group chip, optional viewport point.¦¦grid.openContextMenu(grid.items()[0]);
closeContextMenu¦Request dismissal, return false on close veto.¦¦grid.closeContextMenu();`);
add('GridOptions',`contextMenu¦Opt-in native head/body and group-chip menus; true defaults; object group menu explicit, nested items and lifecycle.¦false¦contextMenu:{head:[{name:'sorting',text:'Sort',items:['sortAsc','sortDesc']}],groups:true}`);
add('GridContextMenuOptions',`touch¦Actual primary touch hold for eligible owned targets; false retains explicit trigger behavior.¦true¦touch:false
head¦Column header commands, false disables area.¦Default header actions¦head:['sortAsc','sortDesc']
body¦Record row/cell actions, false disables area.¦Default body actions¦body:['select','highlight']
groups¦Opt-in group-chip actions; true defaults previous/next, false disables, arrays allow recursive submenus. Requires group panel.¦false in object form¦groups:[{name:'order',text:'Đổi vị trí',items:['moveGroupPrevious','moveGroupNext']}]
commands¦Bounded per-Grid named native callbacks; aliases use command by name, built-in names cannot be overridden. Callback this is Grid; context detached.¦¦commands:{inspect(c){console.log(c.id)}}
copySelectionHeaders¦Explicitly include header row for copySelection, retaining preexisting no-headers default; independent copySelectionNoHeaders/copySelectionWithHeaders commands.¦false¦copySelectionHeaders:true
open¦Synchronous prior-open veto for root and each submenu; menuPath identifies parent branch path.¦¦open:e=>{if(e.id===0)e.preventDefault()}
close¦Synchronous user-close veto for each panel; closing all preflights deepest first. Forced stale cleanup cannot veto.¦¦close:e=>true
select¦Synchronous command veto before close and action; alias target in optional command field.¦¦select:e=>{if(e.name==='destroy'||e.command==='destroy')e.preventDefault()}
activate¦Notification after each native menu panel is mounted and positioned.
deactivate¦Notification after each panel is removed, deepest first.`);

// Alpha.37 locale-aware local filtering.
add('DataSourceOptions',`accentFoldingFiltering¦Locale for local string comparison using Intl search collation; remote provider must implement its own policy.¦undefined¦accentFoldingFiltering:'vi-VN'`);
add('DataSource',`accentFoldingFiltering¦Canonical configured local locale; read-only.¦¦console.log(ds.accentFoldingFiltering);`);
specs.find(c=>c.id==='datasource').funcs.push('matchText');
add('Functions',`matchText¦Explicit locale text equality/substring search; canonical base-letter/mark units; no multi-unit ligature expansion.¦¦console.log(matchText('Đà Nẵng','da nang','contains',true,'vi-VN'));`);

// Alpha.38 native UID lookup.
add('DataSource',`uidFor¦Opaque native runtime UID for a unique typed row ID (local full source or verified remote page).¦¦console.log(ds.uidFor(1));
getByUid¦Detached record for an issued UID in a verified source page or a currently rendered remote virtual Grid lease; unknown/retired/stale returns undefined, no server read.¦¦const uid=ds.uidFor(1);console.log(uid?ds.getByUid(uid):undefined);`);

// Alpha.39 opt-in sort-only original array writeback.
add('DataSourceOptions',`inPlaceSort¦Reorder the original mutable dense local array on committed sort/group with typed schema normalized sort keys; preserve raw object references, no parser reruns or independent-read/CRUD writeback. Reject changed schema membership until explicit replace and reentrant source changes; local only.¦false¦inPlaceSort:true`);
add('DataSource',`inPlaceSort¦Read-only opt-in status, original array sorted on committed sort/group.¦false¦console.log(ds.inPlaceSort);`);

// Alpha.40 native automatic transactional mutation.
add('DataSourceOptions',`autoSync¦Automatically sync each native mutation (local or explicit atomic remote); remote requires batch:true and commitBatch.¦false¦autoSync:true`);
add('DataSource',`autoSync¦Read-only automatic synchronization mode, no hidden retries after an ambiguous receipt.¦false¦console.log(ds.autoSync);`);

// Alpha.41 local logical group paging.
add('DataSourceOptions',`groupPaging¦Treat collapsed group headers and expanded descendants as logical items for local, bounded complete remote, or explicit read-only logical server pagination; nonvirtual Grid only.¦false¦groupPaging:true
groupedPageRead¦Explicit read-only logical server page provider; bounded exact revision/request/rows/aggregates, nonvirtual.¦Không có¦groupedPageRead:async(q,signal)=>{const r=await fetch("/api/orders/grouped",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(q),signal});if(!r.ok)throw Error("Grouped page");return r.json()}`);
add('DataSource',`groupPaging¦Logical group pagination opt-in (local, verified bounded complete remote, or explicit read-only server protocol).¦false¦console.log(ds.groupPaging);
getGroupPage¦Detached logical entries on current settled page.¦¦console.log(ds.getGroupPage());
getGroupPagingExpanded¦Detached typed paths of expanded local logical groups.¦¦console.log(ds.getGroupPagingExpanded());
isGroupPagingExpanded¦Whether a typed group path is expanded.¦¦console.log(ds.isGroupPagingExpanded([{field:'city',value:'Hà Nội'}]));
inspectGroupPagingExpansion¦Validate logical group path and inspect detached count/aggregates without mutating source.¦¦console.log(ds.inspectGroupPagingExpansion([{field:"city",value:"Hà Nội"}],true));
setGroupPagingExpanded¦Expand or collapse a typed group path; parent must be expanded, clamp page and reproject logical stream.¦¦ds.setGroupPagingExpanded([{field:'city',value:'Hà Nội'}],true);`);
add('DataSnapshot',`recordTotal¦Filtered record count, independent of logical total during group paging.¦undefined
groupPage¦Current logical group/record entries in local group paging.¦undefined`);
typeDesc.LocalGroupPath='Typed local group path entry, including Date and undefined.';
typeDesc.GroupPageEntry='Logical group header or record entry for a paged local group stream.';

// Alpha.42 explicit read-only offline page cache.
typeDesc.OfflineStorageAdapter='Synchronous string cache adapter; explicit caller storage scope.';
add('DataSourceOptions',`offlineStorage¦Opt-in remote exact-page storage key or synchronous adapter; optional separate durable journal.¦undefined¦offlineStorage:'orders:tenant:user:v1'`);
add('DataSource',`offlineStorageEnabled¦Read-only opt-in status.¦false¦console.log(ds.offlineStorageEnabled);
online¦Get or set explicit online state; default cache read-only, offlineEdits queues durable changes and reconnect syncs then verifies.¦true¦ds.online(false);console.log(ds.online());ds.online(true);
offlineData¦Get marked offline snapshot (create/update/destroy) or atomically replace an unattempted offline draft; exact cached page only.¦¦const rows=ds.offlineData();console.log(rows);
clearOfflineData¦Explicitly clear persisted and in-memory cache; unresolved journal cannot be discarded.¦¦ds.clearOfflineData();`);
add('DataSnapshot',`offline¦Explicit offline read-only state.¦undefined
cachedAt¦Timestamp of stale exact-page cache when present.¦undefined
offlineStorageError¦Readable cache persistence or validation error.¦undefined`);

// Alpha.43 durable offline atomic transaction journal.
add('DataSourceOptions',`offlineEdits¦Enable offline command staging with explicit remote atomic batch provider and durable journal; default read-only.¦false¦offlineEdits:true
offlineJournal¦Separate synchronous journal key/adapter; string offlineStorage defaults to its own journal namespace.¦undefined¦offlineJournal:'orders:tenant:user:journal'`);
add('DataSource',`offlineEdits¦Read-only opt-in for durable offline command staging.¦false¦console.log(ds.offlineEdits);
hasOfflineChanges¦Whether unresolved durable offline journal exists.¦¦console.log(ds.hasOfflineChanges());
canEditOffline¦Whether exact cached baseline is valid and offline edits can be queued.¦¦console.log(ds.canEditOffline());`);

// Alpha.44 offline data compatibility snapshot and marker types.
typeDesc.OfflineDataState='Native compatibility state marker: create, update, or destroy.';
typeDesc.OfflineDataRecord='Detached offline record with optional __state__ marker; no marker is sent to server.';
add('DataSource',`offlineView¦Detached merged stale view; excludes deletions and includes created rows, without compatibility tombstones.¦¦console.log(ds.offlineView());`);

// Alpha.45 original OData collection adapters.
specs.find(c=>c.id==='datasource').types.push('DataSourceType');
typeDesc.DataSourceType='Explicit read-only OData collection protocol, odata (v2) or odata-v4.';
add('DataSourceOptions',`type¦Native OData v2/v4 read-only GET adapter, exact counts and bounded pages; no CRUD, grouping or SignalR. Requires transport.read, optional schema.model.¦undefined¦type:'odata-v4',transport:{read:'/odata/Orders'}`);
add('DataTransport',`read¦HTTP read URL string or configuration object; type selects native OData collection mapping.¦¦read:'/odata/Orders'`);

// Alpha.46 Grid loading and localized UI.
specs.find(c=>c.id==='grid').types.push('GridLoaderType','GridMessages','GridSelectableMode','GridSelectableOptions');
typeDesc.GridLoaderType='Independent Grid loader: loadingPanel (default) or skeleton.';
typeDesc.GridMessages='Supported Grid text/ARIA keys; strict own data properties, not arbitrary Kendo nested message dictionary.';
typeDesc.GridSelectableMode='Native single/multiple aliases plus row, cell, multiple row and multiple cell migration strings.';
typeDesc.GridSelectableOptions='Native selection mode, cell aggregate keys, checkboxSelection with real leading checkbox column, row/cell mouse and touch range policy and verified grouped or mounted virtual scope.';
add('GridSelectableOptions',`mode¦Selection mode. Row by default.¦row¦mode:'multiple, cell'
cellAggregates¦Native boolean or requested aggregate names. Do not declare at both levels.¦undefined¦cellAggregates:['count']
dragToSelect¦Control mouse drag and touch hold-and-slide in documented multiple row/cell modes; early swipe scrolling remains available.¦true (documented multiple row/cell)¦dragToSelect:false
ignoreOverlapped¦Exclude fully clipped or covered cells from actual multiple-cell gesture ranges, not programmatic ranges.¦false¦ignoreOverlapped:true
checkboxSelection¦Explicit true requires a leading unbound selectable column; enables multiple row selection and optional aggregate metrics.¦undefined¦checkboxSelection:true`);
add('GridOptions',`loaderType¦Pending read UI: circular loadingPanel or bounded skeleton rows; virtual windows preserve geometry and loaded records.¦loadingPanel¦loaderType:'skeleton'
messages¦Typed Grid labels for supported commands, empty/loading/error/retry, toolbar, filter cells, detail and grouping accessibility, clear filter and AI idle/error.¦undefined¦messages:{noRecords:'No records',commands:{create:'New order'}}
encodeTitles¦True displays literal title text; false allows safe attribute-free inline formatting, invalid markup remains literal.¦true¦encodeTitles:false`);
add('GridMessages',`noRecords¦Empty settled page message; emptyText takes precedence.¦undefined¦noRecords:'No records'
filterCellTitle¦Title attribute on filter header cells.¦Ô lọc¦filterCellTitle:'Filter'
toolbarLabel¦Toolbar group accessible label.¦Thanh công cụ bảng¦toolbarLabel:'Orders toolbar'
loading¦Live status text for pending reads.¦Đang tải…¦loading:'Loading orders…'
loadError¦Error panel title and status.¦undefined¦loadError:'Unable to load'
retry¦Error panel retry button label.¦Thử lại¦retry:'Retry'
groupingHeaderLabel¦Accessible name for the owned grouping region.¦undefined¦groupingHeaderLabel:'Group orders'
expandCollapseColumnHeader¦Actual header text with opt-in leading detail column; legacy accessible first-leaf description otherwise.¦undefined¦expandCollapseColumnHeader:'Expand or collapse details'
clearButtons¦Supported clearFiltering/clearSorting/clearGrouping and columnChooserReset in native tools and bulk menu fallback.¦undefined¦clearButtons:{clearFiltering:'Remove filters'}
applyButtons¦Native applySorting/applyGrouping/columnChooserApply labels.¦undefined¦applyButtons:{columnChooserApply:'Apply fields'}
ai¦Native AI idle outputPlaceholder, error, promptPlaceholder and explicit verified success status.¦undefined¦ai:{outputPlaceholder:'No output',error:'Failed'}
commands¦Supported create/edit/destroy/save/cancel/canceledit/update/search/select/sort/group/filter/columnchooser/excel/pdf/selectall and adaptive add labels.¦undefined¦commands:{create:'New order',edit:'Edit order'}
details¦Accessible detail expand/collapse labels before record ID, actual visible button text in dedicated stacked column.¦undefined¦details:{expand:'Open',collapse:'Close'}`);

// Alpha.47 managed row templates.
specs.find(c=>c.id==='grid').types.push('GridRowTemplate','GridRowTemplateContent','GridRowTemplateContext','GridRowTemplateResult','GridHtmlRowTemplate','GridPinnedRowTemplate','GridPinnedRowTemplateContext');
typeDesc.GridRowTemplate='Synchronous native callback returns optional keyed cell/class result or direct safe structural TR markup; Grid owns actual TR/TD and UID.';
typeDesc.GridRowTemplateContent='Literal string, finite number, boolean, null (blank), or a fresh detached DOM Node.';
typeDesc.GridRowTemplateContext='Detached data item and logical display index, typed ID, pin state, visible columns and lifetime AbortSignal.';
typeDesc.GridRowTemplateResult='Keyed native cell overrides, optional safe CSS class names and disposer.';
typeDesc.GridHtmlRowTemplate='Explicit safe HTML keyed to canonical fields; scalar interpolation escapes text, no row structure.';
typeDesc.GridPinnedRowTemplate='Synchronous native pinned callback receives dataItem and default rendered safe row HTML; return safe structural TR string or legacy keyed result.';
typeDesc.GridPinnedRowTemplateContext='Pinned row context extends the managed row context with a lazy default rendered row HTML string.';
add('GridPinnedRowTemplateContext',`row¦Lazy default rendered safe regular/alternate row HTML, with UID and exact colspan, no native controls or listeners. Returned markup derived from it is literal; safe presentation styles allowed.¦¦pinnedRowTemplate:({row})=>row.replace('<tr','<tr style="background-color:#ffe0e0"')`);
add('GridHtmlRowTemplate',`htmlCells¦Static safe HTML cells by declared field; no nested tables, reserved classes or executable expressions.¦¦htmlCells:{name:'<strong>#: name #</strong>'}
className¦Optional validated static row classes (up to eight, no xv- prefix).¦undefined¦className:'my-row'`);
add('GridOptions',`rowTemplate¦Native callback, direct safe single TR static HTML or explicit safe keyed htmlCells for regular data rows. Actual colspan coverage must remain contiguous; incompatible cell editing/selection, stacked or pinned columns fall back to native cells.¦undefined¦rowTemplate:({dataItem})=>({cells:{name:dataItem.name}})
altRowTemplate¦Override regular template for odd logical indexes; callback, direct safe single TR HTML with actual colspan, or safe keyed htmlCells.¦undefined¦altRowTemplate:({dataItem})=>({className:'alternate',cells:{name:dataItem.name}})
pinnedRowTemplate¦Override regular/alternate template for requested pinned row; callback receives detached dataItem and lazy default rendered safe row HTML; direct safe TR, constrained presentation styling, or legacy keyed htmlCells.¦undefined¦pinnedRowTemplate:({pinned})=>({className:'pinned-row',cells:{name:String(pinned)}})`);
add('GridRowTemplateContext',`dataItem¦Detached snapshot of displayed record including pending draft values.¦¦
id¦Native row ID or null when unavailable.¦¦
uid¦Current Grid-owned opaque UID or null until a verified virtual lease exists; never create a new UID in a template.¦¦
index¦Zero-based logical display index, ordinary pages include offset.¦¦
alternate¦True for odd logical index.¦¦
pinned¦Requested top/bottom pin or false.¦false
columns¦Detached descriptors of visible columns.¦¦
signal¦Abort when the rendered row is retired.¦¦`);
add('GridRowTemplateResult',`cells¦Map known field to literal or fresh detached Node; missing key keeps native cell renderer.¦undefined
className¦Up to eight custom class tokens; reserved xv- prefix rejected.¦undefined
dispose¦Optional synchronous cleanup called once when row render retires.¦undefined`);

// Alpha.48 native adaptive Grid actions.
add('GridOptions',`adaptiveMode¦Auto mobile or always-forced native bottom-sheet column menu, filters, modal editor and owned picker controls; default none.¦none¦adaptiveMode:'auto'`);
add('GridOptions',`mobile¦Legacy true enables auto viewport-adaptive rendering, phone forces native bottom sheets, false keeps ordinary controls. Explicit adaptiveMode wins.¦false¦mobile:'phone'`);

// Alpha.49 managed stacked layout.
specs.find(c=>c.id==='grid').types.push('GridDataLayoutMode','GridStackedColumnWidth','GridStackedLayoutSettings');
typeDesc.GridDataLayoutMode='Native column table or responsive stacked data cards, same row source.';
typeDesc.GridStackedColumnWidth='Bounded numeric pixels, px/fr/% string or object with width.';
typeDesc.GridStackedLayoutSettings='Native stacked track configuration; adapts to container width.';
add('GridOptions',`dataLayoutMode¦Native columns or stacked row cards; actual native cell selection and aggregates in either layout on verified flat pages, stacked nonvirtual without pins/row reorder/manual row height.¦columns¦dataLayoutMode:'stacked'
stackedLayoutSettings¦Native validated count or mixed numeric px, px/fr/% and width-object array; measured responsive tracks and visual keyboard.¦{cols:2}¦stackedLayoutSettings:{cols:[120,{width:'2fr'}]}`);
add('GridStackedLayoutSettings',`cols¦1–8 equal tracks or widths number(px), px/fr/% string, or {width}. Responsive count and proportional reduction when constrained.¦2¦cols:[120,{width:'2fr'}]`);
add('Grid',`getDataLayoutMode¦Get current native layout mode.¦¦console.log(grid.getDataLayoutMode());
setDataLayoutMode¦Switch existing surface without replacing source or requesting data; rejects incompatible layout and active editor/mutation.¦¦grid.setDataLayoutMode('stacked',{cols:2});`);

// Alpha.50 metadata-only AI request and explicit validated query preview.
specs.find(c=>c.id==='grid').types.push('GridAIColumn','GridAIRequest','GridAICommand','GridAIResponse','GridAIPreview');
typeDesc.GridAIColumn='Visible field metadata and available native query capabilities, never record data.';
typeDesc.GridAIRequest='Prompt and field metadata only; caller chooses whether to send it anywhere.';
typeDesc.GridAICommand='Closed native query command union: filter, sort, group, aggregate, page.';
typeDesc.GridAIResponse='Structured commands and optional literal message; never executed as code.';
typeDesc.GridAIPreview='Detached query preview and single-use explicitly confirmed apply function.';
add('Grid',`getAIRequest¦Build metadata-only request; no network; caller owns provider.¦¦console.log(grid.getAIRequest('Sort by amount'));
handleAIResponse¦Validate native read-only commands and return a preview. Apply only after user reviews.¦¦const preview = grid.handleAIResponse({commands:[{kind:'sort',sort:[{field:'id',dir:'asc'}]}]}); console.log(preview.query);`);

// Alpha.51 explicit-provider AI dialog and SmartBox search mode.
specs.find(c=>c.id==='grid').types.push('GridAIProvider','GridAIOptions','GridSmartBoxOptions','GridSmartBoxMode');
typeDesc.GridAIProvider='Async caller-owned provider with metadata-only request and AbortSignal.';
typeDesc.GridAIOptions='Explicit provider, labels and prompt examples; no implicit service.';
typeDesc.GridSmartBoxOptions='Native search and optional explicit-provider assistant mode.';
typeDesc.GridSmartBoxMode='Search or AIAssistant; SemanticSearch is not implemented.';
add('GridOptions',`ai¦Explicit application provider enabling a native query assistant toolbar/dialog.¦false¦ai:{provider:async (request,signal)=>({commands:[{kind:'sort',sort:[{field:'id',dir:'asc'}]}]})}
smartBox¦Native search and optional explicit AI provider through one modal; no semantic search.¦false¦smartBox:{activeMode:'Search',searchSettings:{enabled:true}}`);
add('GridAIOptions',`provider¦Caller-owned async provider; receives metadata-only request and cancellation signal.¦¦provider:async (request,signal)=>({commands:[{kind:'sort',sort:[{field:'id',dir:'asc'}]}]})
title¦Literal dialog title.¦Trợ lý AI¦title:'Query assistant'
placeholder¦Prompt input placeholder.¦undefined¦placeholder:'Ask about orders'
promptSuggestions¦Up to eight literal prompt examples; clicking fills input without submitting.¦undefined¦promptSuggestions:['Sort by amount']`);
add('GridSmartBoxOptions',`activeMode¦Initial enabled mode; Search or AIAssistant.¦first enabled¦activeMode:'Search'
placeholder¦Literal shared input hint.¦undefined¦placeholder:'Search orders'
searchSettings¦Optional enabled switch for native search.¦{enabled:true}¦searchSettings:{enabled:true}
aiAssistantSettings¦Optional own explicit provider config or false; omitted reuses ai config.¦undefined¦aiAssistantSettings:false`);

// Alpha.52 explicit execution flags and bounded complete collection.
specs.find(c=>c.id==='datasource').types.push('DataSourceServerOperations');
typeDesc.DataSourceServerOperations='Readonly effective server/client flags; server-paged or bounded complete mixed collection.';
add('DataSourceOptions',`serverPaging¦Remote page requests by default; false requires a bounded complete remote collection and local projections.¦remote:true / local:false¦serverPaging:false
serverFiltering¦Bounded complete mode can independently choose server filtering; server authority preserved.¦serverPaging¦serverFiltering:true
serverSorting¦Bounded complete mode can independently choose server sorting; provider order preserved.¦serverPaging¦serverSorting:true
serverGrouping¦Validated server-paged provider tree, full counts/subtotals and verified page leaves/order; bounded server tree requires server filter/sort.¦serverPaging¦serverGrouping:true
serverAggregates¦Server aggregate contract when serverFiltering true, otherwise local calculation over verified full filtered set.¦serverPaging¦serverAggregates:true
clientReadLimit¦Required on remote serverPaging:false; integer 1–9999, request limit+1 and verify full count.¦undefined¦clientReadLimit:1000`);
add('DataSource',`serverOperations¦Readonly effective execution flags.¦¦console.log(ds.serverOperations);
clientReadLimit¦Configured complete remote collection cap or undefined.¦¦console.log(ds.clientReadLimit);`);

// Alpha.57 transport URL factories and shared map, plus explicit receipt APIs.
specs.find(c=>c.id==='datasource').types.push('TransportParameterMap','TransportMutationKind','HttpMutationOptions','TransportMutationRequest','TransportMutationReceipt','TransportMutationState');
typeDesc.TransportParameterMap='Synchronous shared mapping with discriminating read / mutation operation; per-operation mapping overrides.';
typeDesc.TransportMutationKind='Native create, update, or destroy HTTP mutation kind.';
typeDesc.HttpMutationOptions='Explicit HTTP mutation URL/method, headers, credentials, optional mapper; stable frozen attempt.';
typeDesc.TransportMutationRequest='Typed detached request containing identity, new row and prior loaded row.';
typeDesc.TransportMutationReceipt='Verified final server receipt tied to typed ID and requestId.';
typeDesc.TransportMutationState='Resolved or unresolved attempt state; only uncertain attempts can repeat exactly.';
add('HttpReadOptions',`url¦Static URL or synchronous factory receiving detached query; HTTP(S) only, no credentials/hash/redirect. OData static URLs only.¦¦url:q=>'/api/orders?take='+q.take
parameterMap¦Read-specific plain-object mapper overriding shared transport mapper.¦¦parameterMap:q=>({skip:q.offset,take:q.take})`);
add('DataTransport',`read¦Declarative URL/GET/POST read configuration.¦¦read:{url:'/api/orders',method:'POST'}
parameterMap¦Shared synchronous plain-object mapper; receives data and operation; operation mapper wins. OData disallowed.¦¦parameterMap:(data,op)=>op==='read'?data:{payload:data}
create¦Optional native non-batch POST mutation config. Requires stable record ID.¦¦create:{url:'/api/orders'}
update¦Optional native POST/PATCH/PUT mutation config.¦¦update:{url:r=>'/api/orders/'+r.id,method:'PATCH'}
destroy¦Optional native POST/DELETE mutation config.¦¦destroy:{url:r=>'/api/orders/'+r.id}`);
add('HttpMutationOptions',`url¦Static URL or synchronous factory on detached request/kind, resolved once and retained across uncertain retry.¦¦url:r=>'/api/orders/'+r.id
method¦Create POST; update POST/PATCH/PUT; destroy POST/DELETE.¦operation dependent¦method:'PATCH'
headers¦Static Fetch headers; Idempotency-Key always sourced from the request ID.¦¦headers:{'Accept':'application/json'}
credentials¦Fetch credential policy.¦same-origin¦credentials:'same-origin'
parameterMap¦Operation-specific synchronous plain-object mapper, evaluated once; overrides shared mapper.¦¦parameterMap:r=>({payload:r})`);
add('DataSource',`transportMutationEnabled¦True when native non-batch HTTP mutation config is provided.¦false¦console.log(ds.transportMutationEnabled);
hasTransportMutation¦Whether this operation has a configured transport.¦¦console.log(ds.hasTransportMutation('update'));
getMutationState¦Detached pending/uncertain/rejected/conflict state.¦¦console.log(ds.getMutationState());
retryMutation¦Retry exact immutable uncertain HTTP attempt, never a fresh request.¦¦await ds.retryMutation();
dismissMutation¦Dismiss definitive rejected/conflict receipt; cannot dismiss uncertainty.¦¦ds.dismissMutation();`);

// Alpha.58 server-generated identities.
specs.find(c=>c.id==='datasource').types.push('VerifiedMutationReceipt');
typeDesc.VerifiedMutationReceipt='Last verified mutation receipt including operation kind; independent of subsequent page refresh.';
add('HttpMutationOptions',`serverGeneratedId¦Opt-in create-only server allocation. Send ID null, draft without ID; verify typed assigned ID in committed receipt.¦false¦serverGeneratedId:true`);
add('DataSource',`generatedIdentityCreate¦True when native HTTP create delegates identity allocation to the server.¦false¦console.log(ds.generatedIdentityCreate);
getLastMutationReceipt¦Last verified final receipt, cloned; uncertainty leaves prior verified receipt unchanged.¦undefined¦console.log(ds.getLastMutationReceipt()?.id);`);
add('RecordSchema',`createDraft¦Validate and default non-ID fields; omit generated top-level identity (validated at receipt).¦¦const draft=schema.createDraft({name:'Order'});`);

// Alpha.61 explicit native record handle.
specs.find(c=>c.id==='datasource').types.push('RecordHandle','RecordHandleState','DataRecordRef','DataRecordLookupOptions','DataModelAtOptions','UnidentifiedRecordHandle','UnidentifiedRecordState','NativeModelHandle','DataSourceModelAccess','NativeModelGroup','ProjectedRecordProof');
typeDesc.DataRecordLookupOptions='Explicit opt-in to native stable RecordHandle lookup. Default get(id) / at(index) remain detached.';
add('DataRecordLookupOptions',`model¦Literal true; selects the source-owned stable handle for a unique typed live identity. No mutable Kendo Model or network lookup.¦¦model:true`);
add('DataSource',`record¦Create a native handle for a unique typed ID in the verified source. UID retires on replacement, removal or leaving the verified remote page; get(id) remains detached.¦¦const row=ds.record(1);if(row) console.log(row.toJSON());`);
typeDesc.DataRecordRef='Native typed RowId, plain record with configured ID, or a live source-owned RecordHandle. No proprietary observable model.';
typeDesc.DataModelAtOptions='Explicit model:true and unidentified:true to include unique no-business-ID index records.';
typeDesc.UnidentifiedRecordHandle='Native index record with opaque runtime UID and no fabricated business ID; writable only for simple local sources.';
typeDesc.UnidentifiedRecordState='Detached state of an unidentified record, availability and write policy.';
typeDesc.NativeModelHandle='Union of stable typed RecordHandle and unique unidentified source-owned record.';
typeDesc.DataSourceModelAccess='Stable native model-mode view for source-owned collections, identity and lookup.';
typeDesc.ProjectedRecordProof='Exact loaded record membership proof, optional local index or authoritative remote revision.';
add('DataModelAtOptions',`model¦Literal true.¦¦model:true
unidentified¦Literal true; include unique unidentified index record.¦¦unidentified:true`);
add('ProjectedRecordProof',`revision¦Exact verified remote page revision.
index¦Exact local canonical source index for no-ID record.`);
add('DataSourceModelAccess',`get¦Typed ID native handle for current source.
at¦Zero-based native model lookup, including unique no-ID records.
getByUid¦Exact opaque UID including unique unidentified rows; source scope only.
indexOf¦Canonical index of exact owned live model, no foreign or retired reference.
data¦Full local or verified remote loaded native model collection, including server group structure.
view¦Current page model collection, with grouped page leaves and detached group metadata.
add¦Append and return exact new native model, including ID-less simple local records or receipt-bound ordinary HTTP create in the verified page.
insert¦Zero-based canonical local insertion; return exact native model, no synthetic business ID.
remove¦Remove exact owned model; unique ID-less only on simple local sources.
retryCreate¦Explicit retry of uncertain HTTP create, same immutable request; returns verified loaded model or undefined.`);
typeDesc.NativeModelGroup='Detached native group metadata with actual page or server collection model leaves.';
add('NativeModelGroup',`field¦Canonical group field.
value¦Detached group value.
count¦Verified full group count.
aggregates¦Detached group aggregates.
hasSubgroups¦True for nested group nodes.
items¦Native model leaves or nested group nodes.`);
add('UnidentifiedRecordHandle',`id¦Undefined; no fabricated business identity.
uid¦Opaque runtime record identity.
available¦True only while exact row remains in source scope.
writable¦Only simple local nonbatch online source.
snapshot¦Detached current state.
get¦Read safe own field path.
toJSON¦Detached current row.
set¦Validated local nonidentity top-level field update; remote/protected is read-only.
patch¦Validated local partial update.
subscribe¦Observe initial/source change states; returns unsubscribe.`);
add('DataSource',`modelAccess¦Stable native model view; get(id), at(index), collections, UID and canonical index, plus native add/insert/remove. No implicit lookup fetch.¦¦const models=ds.modelAccess();
projectionModel¦Resolve exact whole detached record to current source native handle. Remote requires same authoritative revision, committed loaded typed ID and no draft; local unidentified requires exact canonical index.¦¦ds.projectionModel(row,{revision:ds.snapshot.revision});`);
add('RecordHandle',`snapshot¦Detached state of a record with available/dirty/new/touched fields; no remote fetch.
get¦Read safe own-property path from current row/draft; unavailable handle throws.
toJSON¦Return detached row or fail if inaccessible or retired.
set¦Validated asynchronous update of a non-identity top-level field.
patch¦Validated asynchronous partial update; identity and nested writes denied.
cancel¦Cancel this record's unsubmitted batch draft.
subscribe¦Initial state and source change snapshots; return unsubscribe.
isNew¦True if a currently accessible record has a staged create.
dirty¦True when this record has pending batch operations.
touchedFields¦Top-level fields present in pending operations, not a net-value diff.
available¦True while the exact UID can access a current verified row/draft.
uid¦Opaque retired-on-replacement runtime identity.
id¦Typed stable row identity.`);

// Alpha.62 drag/drop group panel.
add('GridOptions',`groupPanel¦Opt-in draggable header-to-group panel with group chips, order/direction controls, explicit mobile chooser, onGroup veto and consistent server descriptors.¦false¦groupPanel:true`);

// Alpha.63 nested visual column headers (flat exports and leaf operations).
add('GridOptions',`columns¦Leaf field definitions or recursive title/columns groups, plus unique leading unbound selectable/pinnable/detail controls; native row/col spans, bounded depth, leaves preserve ordering and pinning, stacked breadcrumbs.¦required¦columns:[{title:'Customer',columns:['name','city']},'amount']`);

// Alpha.64 bounded group resize and visibility.
add('Grid',`getColumnGroups¦Detached declared band hierarchy with instance-local IDs and current visible segments.¦¦grid.getColumnGroups()
resizeColumnGroup¦Resize visible adjustable leaves to a bounded total nominal width and return achieved width; hidden/fixed leaves stay unchanged.¦¦grid.resizeColumnGroup(1,520)
showColumnGroup¦Atomically show/hide all leaves in a declared group, never hide last visible leaf.¦true¦grid.showColumnGroup(1,false)`);
add('GridColumnGroupState',`id¦Instance-local stable group ID.
title¦Literal group label.
parentId¦Parent group ID or null for top level.
fields¦All declared leaf fields in current layout order.
visibleFields¦Visible leaf fields in actual display order.
width¦Nominal sum of visible leaf widths.
segments¦Contiguous visible pin/order segments.`);

// Declared column groups and detached state belong to the core Grid catalogue.
specs.find(c=>c.id==='grid').types.push('GridColumnGroup','GridColumnGroupState');
Object.assign(typeDesc,{
 GridColumnGroup:'Recursive visual header band; title and columns; leaf operations remain individually scoped.',
 GridColumnGroupState:'Detached group hierarchy and visible segments; instance-local IDs.'
});
add('GridColumnGroup',`title¦Literal group name.
columns¦Recursive child bands and leaf definitions.`);

specs.find(c=>c.id==='grid').types.push('GridNoRecordsOptions','GridNoRecordsContext','GridNoRecordsContent');
add('GridOptions',`width¦Actual wrapper width, number interpreted as pixels or valid CSS width string; responsive max-width 100% of host.¦auto¦width:'min(100%,900px)'
noRecords¦Boolean or object with safe synchronous text/Node template; verified empty only. false hides empty message. Legacy Xóm default true.¦true¦noRecords:{template:({filtered})=>filtered?'Không có kết quả':'Chưa có dữ liệu'}`);
add('GridNoRecordsOptions',`template¦Literal text or synchronous callback returning text/Node or disposable content; no proprietary template evaluation.¦¦template:ctx=>'Trang '+(ctx.page??'ảo')`);
add('GridNoRecordsContext',`query¦Detached verified query descriptors.
page¦Current page (1-indexed), null for virtual.
pageSize¦Source query page size.
virtual¦Logical virtual mode.
filtered¦Whether filter is applied.
total¦Zero verified visible logical rows.`);

specs.find(c=>c.id==='grid').types.push('GridSize','GridScrollToItemContext','GridItemIndexResolver','GridCopyOptions','GridMappedSelection','GridPasteMode','GridPasteOptions','GridPasteCreateContext','GridPastedEvent','GridBindingWindow','GridBindingWindowEntry');
add('GridOptions',`size¦Small/medium/large per-Grid density and actual row/control geometry. Explicit rowHeight wins; touch controls retain 44px floor.¦theme/default¦size:'small'`);

add('GridScrollToItemContext',`id¦Typed stable record ID.¦¦
query¦Detached current query; map under the same sort/filter/group.¦¦
grouped¦True for logical grouped virtual rows.¦¦
expandedGroups¦Current expanded paths only.¦¦
includeFooters¦Whether logical group footers occupy index positions.¦¦
revision¦Current grouped data revision, null for flat.¦¦
total¦Current logical row count, including group rows if grouped.¦¦
signal¦Abort signal for superseded or stale request; use in fetch.¦¦`);

add('GridCopyOptions',`delimiter¦One safe delimiter character, default tab.¦\t¦delimiter:','
delimeter¦Migration alias for historical spelling; must agree if both supplied.¦¦delimeter:';'`);
add('GridMappedSelection',`id¦Stable typed record ID.¦¦
values¦Detached selected values keyed by visible column field path; sparse fields omitted.¦¦`);

add('GridOptions',`pasteMode¦Initial replace/insert mode. Insert requires row factory.¦replace¦pasteMode:'replace'
pasteCreate¦Synchronous per-row stable-ID/default factory, receiving relative index, fields and raw cell values.¦undefined¦pasteCreate:({index})=>({id:100+index,name:''})
onPasted¦Post-success detached items/type/cells/phase after local apply or remote stage. Legacy onPaste veto remains before write.¦undefined¦onPasted:e=>console.log(e.type,e.phase,e.items)`);
add('GridPasteOptions',`mode¦Explicit replace or insert for this call; default toolbar mode.¦undefined¦mode:'insert'
startField¦First visible editable field for insert, defaults selected field or first writable in empty grid.¦undefined¦startField:'name'`);
add('GridPasteCreateContext',`index¦Zero-based row index within pasted payload.¦¦
fields¦Visible target field paths in order.¦¦
values¦Detached raw strings for the new row.¦¦`);
add('GridPastedEvent',`type¦Replace or insert.¦¦
items¦Detached affected records after successful apply/stage.¦¦
cells¦Detached affected typed IDs and fields.¦¦
phase¦Committed or staged; staged is not a server commit.¦¦`);

add('GridBindingEvent',`window¦Verified remote virtual render window; omitted for ordinary and local virtual binding.¦undefined¦`);
add('GridBoundEvent',`window¦Verified remote virtual render window accepted before rendering.¦undefined¦`);
add('GridBindingWindow',`mode¦remoteFlat or remoteGrouped.¦¦
start¦First logical index in attempted render range inclusive.¦¦
end¦End logical index exclusive.¦¦
total¦Logical count including group entries.¦¦
recordTotal¦Record count from verified server response.¦¦
revision¦Verified grouped revision, flat null.¦¦
complete¦False when verified entries cover only part of render range; absent indices are placeholders.¦¦
entries¦Detached verified actual records/group headers/footers; no placeholder records.¦¦`);

add('ChoiceOptions',`delay¦Độ trễ lọc khi gõ, 0–10000 ms. Cùng ý nghĩa debounceMs; nếu khai cả hai phải bằng nhau. Đóng popup hoặc disable huỷ debounce; search() lập tức.¦300 ms (giữ mặc định Xóm UI)¦delay:500
enable¦Cho phép nhập/chọn từ UI ngay khi tạo; nghịch đảo disabled, nếu khai cả hai phải nhất quán. enable() thay đổi lúc chạy; cascade có thể vẫn khoá.¦true¦enable:false`);

add('ChoiceOptions',`height¦Chiều cao tối đa danh sách gợi ý, 80–640 px nguyên; danh sách ngắn tự co. Giới hạn viewport, virtual.maxHeight hoặc paged.scroll.maxHeight nhỏ hơn được ưu tiên. Header/footer/pager không tính vào chiều cao list.¦Mặc định Xóm UI theo chế độ và viewport¦height:180`);

add('ChoiceOptions',`onDataBound¦After verified native choice binding; legacy detached items first, immutable event second with sender/context, source, term, offset, total and range. Empty accepted results emit; stale, failed, gated and paint-only do not.¦¦onDataBound:function(items,e){console.log(this===e.sender,items.length,e.total)}`);
add('ChoiceOptions',`onSelecting¦Before user selects a rendered choice or null label. Native cancellable event, return false or preventDefault; programmatic value/select do not fire. Existing onSelect(item) remains compatible.¦¦onSelecting:e=>{if(e.dataItem?.value===2)e.preventDefault()}`);
add('ChoiceSelectingEvent',`item¦Actual owned native option HTMLElement (including null label).
dataItem¦Detached Choice or null for option label.
sender¦Actual ChoiceWidget instance.
defaultPrevented¦True if preventDefault was called.
preventDefault¦Cancel selection synchronously, preserving current value and popup.`);

for(const c of specs.filter(c=>['datepicker','datetimepicker','dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('WidgetOpeningEvent');
add('DateOptions',`onOpening¦Before native calendar opens, preventDefault or false cancels; actual sender. DateTime opens combined calendar/time at date view. Existing onOpen stays post-open.¦¦onOpening:e=>e.preventDefault()`);
add('ChoiceOptions',`onOpening¦Before opening a closed suggestion list (open/search/typing/focus); preventDefault or false cancels opening and user-driven request, leaves free text input usable. Existing onOpen stays post-open.¦¦onOpening:e=>e.preventDefault()`);
add('ChoiceOptions',`onClosing¦Before closing suggestions; preventDefault or false keeps popup active; accepted selection is not rolled back. Forced teardown bypasses veto.¦¦onClosing:e=>e.preventDefault()`);
add('DateOptions',`onClosing¦Before closing the calendar; preventDefault or false keeps popup open. Forced teardown bypasses veto.¦¦onClosing:e=>e.preventDefault()`);
add('WidgetOpeningEvent',`sender¦Actual native widget instance.
view¦date or suggestions; combined DateTime popup begins with date.
defaultPrevented¦True after synchronous preventDefault.
preventDefault¦Veto opening before visibility or user-driven read.`);

// Alpha.109 canonical event; legacy callback stays backward compatible.
add('DropDownListOptions',`change¦Committed Kendo-style change including actual dependent parent-commit reset; sender and previous/value/source; own programmatic setters silent.¦¦change:e=>console.log(e.sender,e.value,e.source)`);
add('ComboBoxOptions',`change¦Committed user input/selection and dependent parent-commit reset. Native text plus selected typed dataValue/previousDataValue.¦¦change:e=>console.log(e.value,e.dataValue,e.source)`);

// Shared options are structural inheritance, so keep historical per-component
// routes and descriptions while documenting the reusable contracts as types.
for(const c of specs.filter(c=>['datepicker','datetimepicker','dropdownlist','multiselect','autocomplete','combobox','numerictextbox'].includes(c.id))){
 c.option.push('InputFieldOptions','InputAppearanceOptions');
 c.types.push('InputAppearanceOptions','InputFieldOptions','InputSize','InputRounded','InputFillMode','InputMode','WidgetLifecycle','ValueWidget','WidgetValueChangeEvent');
 if(['datepicker','datetimepicker','numerictextbox'].includes(c.id))c.types.push('ValidatedValueWidget')
}
specs.find(c=>c.id==='grid').types.push('InputAppearanceOptions','InputSize','InputRounded','InputFillMode','InputMode');
Object.assign(typeDesc,{
 InputAppearanceOptions:'Reusable native input appearance preset; spread unchanged into Date/DateTime/Numeric/choices or Grid inputAppearance. No source, value, callback or validation policy.',
 InputFieldOptions:'Shared field metadata and interaction flags, extends appearance. Component-specific value, formatting and validation remain independent.',
 InputSize:'Shared native input size vocabulary. Actual mobile minimums and Grid density remain contextual.',
 InputRounded:'Shared border-radius vocabulary, theme default when omitted.',
 InputFillMode:'Shared solid/outline/flat appearance; focus indication remains visible.',
 InputMode:'Native keyboard hint. Noneditable choice filter none forces none; numeric/date default depends on format.',
 WidgetLifecycle:'Structural lifecycle for native inputs: element, focus, enable, readonly, destroy. Destroying a widget does not dispose an external DataSource.',
 ValueWidget:'Typed committed value getter and silent-by-default setter, plus widget lifecycle.',
 ValidatedValueWidget:'Date/DateTime/Numeric extend ValueWidget with actual current draft validity; choices are not falsely represented as validated numeric/date fields.',
 WidgetValueChangeEvent:'Common typed committed event shape with actual sender, detached previous/value and source discriminant; no promise all component event sources are identical.'
});
for(const t of ['WidgetLifecycle','ValueWidget','ValidatedValueWidget','WidgetValueChangeEvent'])resultScopes.add(t);
add('InputAppearanceOptions',`
size¦Reusable native small/medium/large input geometry. Contextual mobile minimums still apply.¦Theme default¦size:'large'
rounded¦Reusable rounded none/small/medium/large/full.¦Theme default¦rounded:'medium'
fillMode¦Native solid/outline/flat field styling.¦solid¦fillMode:'outline'
inputMode¦Native inputmode keyboard hint; special readonly/nonfiltering constraints remain.¦Component default¦inputMode:'text'
`);
add('InputFieldOptions',`
label¦Accessible field label.¦Component default¦label:'Khách hàng'
placeholder¦Literal text hint; does not change committed value.¦Component default¦placeholder:'Nhập giá trị'
disabled¦Initial disabled interaction; enable() controls subsequently.¦false¦disabled:true
readonly¦Prevent user changes, retain programmatic API.¦false¦readonly:true
`);
add('GridOptions',`inputAppearance¦Shared native value editor and filter appearance preset only. Column override wins; numericEditor.inputMode remains explicit; Grid controls values, labels, validation, data source and filter operators.¦Theme/default¦inputAppearance:{size:'medium',rounded:'large',fillMode:'outline'}`);
add('GridColumn',`inputAppearance¦Override individual shared appearance keys for this field's native filter and editor. No raw callback/source/validation injection. Snapshot detached from caller and getColumns.¦Grid inputAppearance¦inputAppearance:{rounded:'full',inputMode:'numeric'}`);

for(const c of specs.filter(c=>['datepicker','datetimepicker','dropdownlist','multiselect','autocomplete','combobox','numerictextbox'].includes(c.id)))c.types.push('InputFieldPatch','FieldConfigurable','ConfigurableValueWidget');
Object.assign(typeDesc,{
 InputFieldPatch:'Live shared field-only patch; undefined/omitted leaves unchanged, null resets component default. Invalid keys/accessors reject before mutation. No value, source, format or callback injection.',
 FieldConfigurable:'Opt-in live field configuration capability independent of existing ValueWidget contract.',
 ConfigurableValueWidget:'ValueWidget plus FieldConfigurable; compose without forcing unrelated widget APIs.'
});
resultScopes.add('FieldConfigurable');resultScopes.add('ConfigurableValueWidget');
for(const scope of ['DatePicker','ChoiceWidget','NumericTextBox'])add(scope,`
getFieldOptions¦Detached requested field appearance/text and interaction flags (choice cascade may still block). No data source or value.¦¦console.log(widget.getFieldOptions())
setFieldOptions¦Atomic validated live shared field patch. Existing widget/input retained, appearance/text updates preserve draft, caret and open popup. Disable/readonly forces native close and cancels choice interaction; null resets component default. No configuration-induced change or value/source mutation.¦¦widget.setFieldOptions({size:'large',rounded:'full',readonly:true})
`);
for(const c of specs.filter(c=>['datepicker','datetimepicker'].includes(c.id)))c.types.push('DateOptionsPatch','DateSetOptionsConfig');
typeDesc.DateOptionsPatch='Validated live update for all exposed native DateOptions and DateTimeOptions; null clears optional config; explicit value is Date/null.';
typeDesc.DateSetOptionsConfig='Explicit migration value precedence. Default preserve retains current; initial resets to the original construction value if supplied. Explicit patch.value wins.';
add('DateSetOptionsConfig',`valueMode¦Default preserve; initial selects documented construction-value priority if a value was supplied, otherwise current is retained. Explicit patch.value wins.¦preserve¦{valueMode:'initial'}`);
add('DatePicker',`setOptions¦Native transactional option update including culture, format, masks, value/bounds, view, cadence, callbacks and popup placement. The shared field-only live patch remains supported; dirty grammar changes reject without altering draft. Explicit valueMode:initial preserves migration value priority; popup replacement closes active overlay once, keeps input and blocks retired controls.¦¦widget.setOptions({format:'D',culture:'fr-FR'},{valueMode:'initial'})`);

specs.find(c=>c.id==='grid').types.push('GridDateInputOptions','DateMessages','DateInputMessages');
typeDesc.GridDateInputOptions='Safe detached plain-data subset of native DatePicker/DateTimePicker options for date/datetime Grid fields. Independent editor/filter presets; time-specific options rejected on date-only columns. No callback/value/source injection.';
add('GridOptions',`dateMessages¦Shared detached native DateMessages preset for all built-in date/datetime filter and editor controls. Column and purpose-specific messages override individual keys.¦undefined¦dateMessages:{dateInput:{day:'Ngày',month:'Tháng',year:'Năm'}}`);
add('GridDateInputOptions',`messages¦Purpose-specific calendar and segment labels override column and Grid messages, merging nested dateInput keys.¦Grid and column messages¦messages:{dateInput:{day:'Ngày lọc'}}`);
add('DateMessages',`dateInput¦Literal localized placeholders of the native mask's empty segments; custom width independent of canonical numeric positions. Requires dateInput:true to display.¦legacy underscores¦dateInput:{day:'Ngày',month:'Tháng',year:'Năm'}
weekColumnHeader¦Full accessible description and tooltip for the visible week-number column, without widening the header. Requires weekNumber:true.¦visible week label¦weekColumnHeader:'Số tuần ISO trong năm'`);
add('DateInputMessages',`day¦Placeholder for the empty day segment.¦__¦day:'Ngày'
month¦Placeholder for the empty month segment.¦__¦month:'Tháng'
year¦Placeholder for the empty year segment.¦____¦year:'Năm'
hour¦Placeholder for the empty 12/24-hour segment.¦__¦hour:'Giờ'
minute¦Placeholder for the empty minute segment.¦__¦minute:'Phút'
second¦Placeholder for the empty second segment if seconds format enabled.¦__¦second:'Giây'
dayperiod¦Placeholder for the empty AM/PM segment; actual committed AM/PM remains ASCII.¦__¦dayperiod:'Buổi'
weekday¦Placeholder for derived weekday in separated ddd/dddd + fixed numeric segmented masks; localized name replaces label when date is complete.¦undefined¦weekday:'Thứ'`);
add('GridColumn',`
dateMessages¦Override individual Grid DateMessages keys and merge nested dateInput labels for this leaf's built-in date/datetime controls, unless a purpose-specific override wins.¦Grid dateMessages¦dateMessages:{dateInput:{month:'Tháng cột'}}
dateEditor¦Native date/datetime configuration in all Grid edit modes. Retains exact original Date on unchanged edits; incompatible original value blocks save. Explicit inputMode wins over shared appearance.¦undefined¦dateEditor:{format:'yyyy-MM-dd',dateInput:true,autoAdjust:false}
dateFilter¦Independent native date/datetime configuration in row and menu/two-condition filters. Valid committed typed Date values, no invalid HTTP query; previous incompatible filter remains until replaced or cleared.¦undefined¦dateFilter:{format:'yyyy-MM-dd',timeFormat:'HH:mm:ss'}
`);

specs.find(c=>c.id==='dropdownlist').types.push('ChoiceFilterPlacement');
typeDesc.ChoiceFilterPlacement="Default inline compatibility search or opt-in separate popup/adaptive input for filterable DropDownList only.";
add('DropDownListOptions',`filterPlacement¦Independent actual popup/adaptive filter input, while the display and typed selected value stay committed. Filter must be enabled.¦inline¦filterPlacement:'popup',filterTitle:'Tìm sản phẩm',filter:'contains',adaptiveMode:'auto'`);
add('ChoiceWidget',`filterInput¦Actual native HTMLInputElement where a DropDownList user searches, inline or independent popup/adaptive. undefined for unfiltered, other widgets or destroyed instance. Not a jQuery object.¦¦console.log(widget.filterInput)`);

specs.find(c=>c.id==='numerictextbox').types.push('NumericOptionsPatch');
typeDesc.NumericOptionsPatch='Atomic live subset of native numeric and shared field configuration. Omitted/undefined unchanged, null resets defaults; unknown value/callback/template injection rejected.';
add('NumericTextBox',`
options¦Effective detached active configuration, current raw value, actual bounds/precision/factor/state and cloned affixes; requested initial getOptions snapshot remains separate. Read-only property, do not mutate live internals.¦¦console.log(widget.options)
setOptions¦Validated atomic native numeric+shared field patch. Current raw value/changed step must remain exactly representable, dirty or IME numeric change rejects; same input and spinner, no change/spin callback. Not arbitrary constructor replacement.¦¦widget.setOptions({culture:'en-US',format:'c2',currency:'USD',decimals:3,step:0.005,factor:2.5})
`);


specs.find(c=>c.id==='grid').types.push('GridColumnMenuOptions','GridColumnMenuVisibilityOptions','GridColumnMenuGroup','GridColumnMenuMessages');
Object.assign(typeDesc,{
 GridColumnMenuOptions:'Native nested Grid column-menu options; independent from header sorting/row filtering and layout. Classic/modern/tabbed native views, optional global tools; no proprietary menu runtime.',
 GridColumnMenuVisibilityOptions:'Sort the visibility list by title and organize displayed leaf titles in labeled groups; never reorder canonical Grid columns.',
 GridColumnMenuGroup:'One labeled visibility section, referring to exact unique displayed leaf titles. Missing, excluded, repeated or ambiguous title rejected.',
 GridColumnMenuMessages:'Literal text overrides for supported native actions. No HTML interpolation; buttonTitle supports {0} for displayed leaf title.'
});
add('GridOptions',`columnMenu¦Boolean or native nested column-menu configuration. false hides column menus; dedicated menu filter remains independently available. Omitted preserves existing true default (unlike Kendo).¦true¦columnMenu:{sortable:false,filterable:true,columns:{sort:'asc'},adaptiveMode:'auto'}`);
add('GridColumn',`
columnMenu¦false suppresses this leaf header menu; independently enabled menu filter gets dedicated trigger. Body/header sorting and programmatic APIs unaffected.¦true¦columnMenu:false
menu¦false excludes this leaf from visibility lists, not the actual Grid nor other visibility APIs.¦true¦menu:false
`);
add('GridColumnMenuOptions',`
sortable¦Enable sort actions in column menu only; global/leaf sortable still governs actual sorting.¦true¦sortable:false
filterable¦Enable condition/distinct filter actions in column menu only; row filtering remains independent.¦true¦filterable:false
columns¦Boolean visibility action or nested list sorting/grouping; does not change data source or column order.¦true¦columns:{sort:'asc',groups:[{title:'Đơn hàng',columns:['Mã đơn','Số tiền']}]}
adaptiveMode¦Effective mobile adaptive popup and its nested filter pickers. Inherits Grid adaptiveMode when omitted.¦Grid adaptiveMode¦adaptiveMode:'auto'
messages¦Literal menu text overrides with detached snapshot; supported action keys only.¦Vietnamese defaults¦messages:{buttonTitle:'Tùy chọn {0}',columns:'Chọn cột'}
`);
add('GridColumnMenuVisibilityOptions',`
sort¦asc/desc by displayed title using Vietnamese collator; equal labels keep canonical order. null/undefined current column order.¦null¦sort:'desc'
groups¦Declared section order, members exact displayed leaf titles; each leaf at most once; ungrouped eligible leaves follow the groups. Unknown/excluded/ambiguous/repeated members reject.¦null¦groups:[{title:'Thông tin',columns:['Khách hàng','Thành phố']}]
`);
add('GridColumnMenuGroup',`
title¦Literal unique nonempty section title.¦Required¦title:'Đơn hàng'
columns¦Exact unique leaf titles; field is the displayed fallback if title omitted.¦Required¦columns:['Mã đơn','Số tiền']
`);
add('GridColumnMenuMessages',`
buttonTitle¦Accessible header button label, replaces every {0} with literal displayed column title.¦Menu {0}¦buttonTitle:'Tùy chọn {0}'
columns¦Visibility submenu label; native disclosure marker appended.¦Cột hiển thị¦columns:'Chọn cột'
filter¦Condition filter submenu label; native disclosure marker appended.¦Bộ lọc¦filter:'Điều kiện'
sortAscending¦Ascending sort action.¦Sắp xếp tăng¦sortAscending:'Tăng dần'
sortDescending¦Descending sort action.¦Sắp xếp giảm¦sortDescending:'Giảm dần'
groupColumn¦Group action.¦Nhóm theo cột¦groupColumn:'Gom nhóm'
ungroupColumn¦Ungroup action.¦Bỏ nhóm¦ungroupColumn:'Bỏ gom nhóm'
lock¦Left-lock action when native lock mode enabled.¦Khóa cột bên trái¦lock:'Khóa trái'
unlock¦Unlock action when native lock mode enabled.¦Mở khóa cột¦unlock:'Mở khóa'
stick¦Sticky action when native sticky mode enabled.¦Dính cột khi cuộn¦stick:'Dính cột'
unstick¦Unstick action in native sticky mode.¦Bỏ dính cột¦unstick:'Bỏ dính'
moveNext¦Move right within same native pin section.¦Chuyển sang phải¦moveNext:'Sang phải'
movePrev¦Move left within same native pin section.¦Chuyển sang trái¦movePrev:'Sang trái'
autoSizeColumn¦Native individual fit action text; width based on actual loaded rendered cells.¦Tự vừa độ rộng¦autoSizeColumn:'Vừa nội dung'
settings¦Adaptive header title; leaf title becomes subtitle.¦Leaf title¦settings:'Tùy chỉnh cột'
`);

specs.find(c=>c.id==='grid').types.push('GridToolbarOptions','GridToolbarItem','GridToolbarCommand','GridToolbarCommandItem','GridToolbarActionItem','GridToolbarActionEvent','GridToolbarSeparator','ToolbarActionItem','ToolbarActionEvent');
Object.assign(typeDesc,{
 GridToolbarOptions:'Explicit native command list; omitted or boolean keeps legacy behavior. Contextual batch and required recovery remain accessible.',
 GridToolbarItem:'Native built-in name, command descriptor, typed custom callback, separator or spacer. No arbitrary ToolBar/jQuery template.',
 GridToolbarCommand:'Supported native create/save/cancel/search/refresh/CSV/clearFilters/columns/sort/group/filter/columnChooser/edit/destroy/update/canceledit/excel/pdf/paste/aiAssistant/smartBox/selectAll. Commands reuse actual Grid operations and guards.',
 GridToolbarCommandItem:'Built-in command label configuration; does not override native capability or retry status.',
 GridToolbarActionItem:'Typed Grid specialization of the common ToolbarActionItem<TSender>, with actual Grid sender and source-scoped cancellation.',
 GridToolbarActionEvent:'Typed Grid specialization of ToolbarActionEvent<TSender>, actual sender, command name and AbortSignal.',
 GridToolbarSeparator:'Desktop structural separator or flexible spacing; hidden on mobile to keep command wrapping compact.',
 ToolbarActionItem:'Generic component-owned action type with literal labels, disabled flag and typed sender/this/AbortSignal; current runtime implementation is Grid.',
 ToolbarActionEvent:'Generic immutable action event shape with actual sender, name and AbortSignal.'
});
add('GridOptions',`toolbar¦Boolean legacy behavior or explicit native array/items object; built-ins use actual Grid methods, custom actions typed and source-scoped. Critical recovery stays available, no arbitrary Kendo template/overflow.¦true¦toolbar:{items:['search',{name:'create',text:'Tạo đơn'},{type:'spacer'},'csv']}`);
add('GridToolbarOptions',`items¦Ordered native commands, typed custom actions and separators; duplicate names and unsupported item kinds rejected. Up to 64 items.¦Required¦items:['search',{name:'create',text:'Tạo đơn'},'refresh']
showInactiveTools¦Explicitly display inactive selected-record tools disabled; false hides them; legacy controls unchanged.¦false¦showInactiveTools:true`);
add('GridToolbarCommandItem',`
type¦Optional native button marker.¦button¦type:'button'
name¦One supported native command name, not proprietary ToolBar arbitrary item.¦Required¦name:'create'
text¦Literal command label; search input label/placeholder; dynamic batch retry/pending state takes precedence.¦Native localized label¦text:'Tạo đơn'
title¦Literal tooltip; native disabled reason takes precedence.¦Native label/reason¦title:'Tạo đơn mới'
`);
add('GridToolbarSeparator',`type¦Desktop separator or flexible spacer; mobile hides structural spacing and wraps commands.¦Required¦type:'separator'`);
add('ToolbarActionItem',`
type¦Optional native button marker.¦button¦type:'button'
name¦Unique typed command identifier; built-in/reserved names not allowed as custom.¦Required¦name:'inspect'
text¦Literal display text.¦name¦text:'Kiểm tra'
title¦Literal tooltip.¦undefined¦title:'Xem số hàng'
disabled¦Initial fixed disabled custom item, independent of in-flight action guard.¦false¦disabled:true
action¦Typed callback with actual sender as this, immutable event and AbortSignal. Pending action disabled/deduplicated; replacement or destroy aborts and suppresses stale result/error. Callback must honor signal.¦Required¦action({sender,signal}){signal.throwIfAborted();console.log(sender)}
`);
add('ToolbarActionEvent',`
sender¦Actual owning typed component, also callback this.¦¦event.sender
name¦Exact validated toolbar command name.¦¦event.name
signal¦AbortSignal scoped to owning component/source/action.¦¦event.signal
`);


specs.find(c=>c.id==='grid').types.push('ChoiceMessages');
typeDesc.ChoiceMessages='Shared native literal choice text presets: all documented Kendo DropDownList, ComboBox, AutoComplete and MultiSelect messages keys, plus native loading/gated/retry and paging aliases. Reuse one plain object across standalone choice widgets, Grid defaults or a column override.';
for(const scope of ['DropDownListOptions','ComboBoxOptions','AutoCompleteOptions','MultiSelectOptions'])add(scope,`messages¦Shared literal ChoiceMessages. All documented keys relevant to this choice mode; native extended loading/gating/retry and legacy aliases retained. Snapshot; no value/source/event options.¦Vietnamese defaults¦messages:{noData:'Không có kết quả',clear:'Xóa mục',filterInputPlaceholder:'Tìm lựa chọn'}`);
add('GridOptions',`choiceMessages¦Shared choice text-only preset for actual Grid editor/filter choice widgets including operator and logical comboboxes and page-size picker. Column keys override for field controls. Detached; no values/source/validation injected.¦Vietnamese defaults¦choiceMessages:{open:'Mở mục',noData:'Không có dữ liệu',filterInputPlaceholder:'Tìm mục'}`);
add('GridColumn',`choiceMessages¦Override individual Grid shared ChoiceMessages keys for the leaf's native choice controls in filters/editors. getColumns returns detached copy. No effect on unrelated input types or paging.¦Grid choiceMessages¦choiceMessages:{noData:'Không có trạng thái',filterInputPlaceholder:'Tìm trạng thái'}`);
add('ChoiceMessages',`
filterInputPlaceholder¦DropDownList filter input placeholder (popup separate input or inline only while open; closed field label preserved, no filter mode ignored).¦Native field/filter hint¦filterInputPlaceholder:'Tìm món'
noData¦Default native no-data template text only for actual empty data/result; user noDataTemplate overrides. Loading/gated/error remain separate.¦Không có dữ liệu¦noData:'Không có kết quả'
clear¦Clear-button title and accessible action label when clearButton enabled. Native actual committed clear.¦Xóa lựa chọn¦clear:'Xóa giá trị'
deleteTag¦MultiSelect removal tooltip exactly as supplied; accessible name appends selected item's label. Overrides native remove alias.¦remove or Bỏ¦deleteTag:'Gỡ thẻ'
downArrow¦MultiSelect arrow tooltip and accessible label if arrow visible. Overrides native open alias.¦open or Mở danh sách¦downArrow:'Mở nhóm lựa chọn'
selectAll¦Sticky loaded-scope toggle label in all checked/mixed states; loaded count suffix remains explicit, no extra fetching.¦Chọn/Bỏ chọn mục đã tải¦selectAll:'Chọn mục'
singleTag¦MultiSelect single tag count suffix, preserving real selected count; available with tagMode single.¦mục đã chọn¦singleTag:'mục trong giỏ'
open¦Native legacy open-button label; MultiSelect downArrow takes precedence.¦Mở danh sách¦open:'Mở mục'
remove¦Native legacy chip removal prefix; MultiSelect deleteTag takes precedence.¦Bỏ¦remove:'Gỡ'
`);

for(const c of specs.filter(c=>['dropdownlist','multiselect','autocomplete','combobox'].includes(c.id)))c.types.push('ChoiceRefreshMode','ChoiceRefreshOptions');
typeDesc.ChoiceRefreshMode='Shared choice refresh default mode: reload (legacy) or repaint (Kendo-style no-read refresh).';
typeDesc.ChoiceRefreshOptions='Choice refresh invocation override; read:false re-renders loaded projection without server requests or binding changes.';
for(const scope of ['DropDownListOptions','MultiSelectOptions','AutoCompleteOptions','ComboBoxOptions'])add(scope,`refreshMode¦Shared instance refresh mode. repaint makes a no-arg refresh() only repaint verified loaded items. reload retains native default.¦reload¦refreshMode:'repaint'`);
add('ChoiceRefreshOptions',`read¦Explicitly true to reload or false to repaint; omitted uses instance refreshMode. No source/selection mutation when false.¦instance mode¦{read:false}`);
add('ChoiceWidget',`repaint¦Synchronously refresh currently loaded options, their templates and footer without any data read. Preserves current term/caret, typed value, focus, page, verified virtual window, pending requests and event counts. Header factory stays mounted.¦¦widget.repaint();`);

specs.find(c=>c.id==='datasource').types.push('DataQueryOptions','DataQuerySort','DataQueryGroup');
typeDesc.DataQueryOptions='Complete bounded query intent: all descriptors replaced, page 1 and original configured size if omitted. Object/array descriptors supported; no callback or arbitrary executable expressions.';
typeDesc.DataQuerySort='One typed sort descriptor; direction defaults to ascending.';
typeDesc.DataQueryGroup='One typed group descriptor; direction defaults to ascending and optional detached group aggregate descriptors.';
add('DataSource',`queryData¦Atomic full query replacement with one ordinary verified remote read; omitted descriptors clear, paging defaults to original configured size. Rejects errors, veto, stale and disposed queries. Preserves native query getter and partial setQuery.¦page:1, configured pageSize¦await ds.queryData({page:2,pageSize:20,sort:{field:'id',dir:'desc'},filter:{field:'paid',operator:'eq',value:true}});¦No implicit fetch-all, group/CRUD correction may require another read, verified complete cache may require none.`);
add('DataQueryOptions',`
page¦Positive safe 1-based page, checked offset.¦1¦page:2
pageSize¦Bounded positive integer, up to 10000 or 1000 logical grouped page. Omitted resets original size; never unbounded.¦configured size or 25¦pageSize:20
sort¦Single sort descriptor or array; clear with null/omitted. Direction defaults asc.¦[]¦sort:{field:'amount',dir:'desc'}
filter¦Typed filter leaf, nested group, or array root treated as AND; null/omitted/empty array clears.¦null¦filter:[{field:'paid',operator:'eq',value:true}]
group¦One group or array of typed group descriptors, each may include aggregates. Null/omitted clears.¦[]¦group:{field:'city'}
aggregate¦One aggregate or array; verified global metadata, omitted clears.¦[]¦aggregate:{field:'amount',aggregate:'sum'}
`);
add('DataQuerySort',`field¦Safe native record path.¦¦field:'id'
dir¦Ascending or descending.¦asc¦dir:'desc'`);
add('DataQueryGroup',`field¦Safe native record path.¦¦field:'city'
dir¦Ascending or descending group order.¦asc¦dir:'desc'
aggregates¦Detached per-group aggregate descriptors.¦[]¦aggregates:[{field:'amount',aggregate:'sum'}]`);

const csvGrid=specs.find(c=>c.id==='grid');csvGrid.types.push('GridCsvConfig','CsvFormatOptions','CsvLimitMode','CsvLineSeparator','CsvLimitReport','CsvResult','CsvColumn');csvGrid.funcs.push('toCsvWithReport');
typeDesc.GridCsvConfig='Detached Grid CSV defaults and explicit verified remote all-read bound. An explicit configuration defaults to page/no BOM; omitted configuration retains legacy defaults.';
typeDesc.CsvFormatOptions='Reusable native CSV formatter options, no DOM/network. UTF-8 output, formula protection, explicit limits and report.';
typeDesc.CsvLimitMode='Reject an exceeded limit (default) or explicitly truncate and report omissions.';
typeDesc.CsvLineSeparator='Standard CRLF, LF or CR row separator.';
typeDesc.CsvLimitReport='Pre-event immutable count of original/exported/omitted records, columns and cells.';
typeDesc.CsvResult='CSV string with immutable native limit report.';
typeDesc.CsvColumn='Ordered native CSV field/title metadata, optionally hidden.';
add('GridOptions',`csv¦Native CSV format/default scope, safe explicit remoteAllLimit, snapshots options before mount. Without csv preserves legacy defaults.¦legacy defaults¦csv:{fileName:'orders.csv',allPages:true,remoteAllLimit:500,includeUTF8BOM:true}`);
const csvFields=`
delimiter¦One printable character or tab (not quote/newline/control).¦,¦delimiter:';'
lineSeparator¦CRLF, LF or CR.¦CRLF¦lineSeparator:'\n'
includeUTF8BOM¦Prefix UTF-8 BOM if true. Configured Grid default false; legacy no csv default true.¦false (configured)¦includeUTF8BOM:true
preventFormulaInjection¦Prefix formula-shaped strings including leading whitespace/control and fullwidth markers. Real numeric negatives remain numeric.¦true¦preventFormulaInjection:true
maxRows¦Maximum data rows, excludes header. Exceeding rejects unless truncate explicitly selected.¦1000000 (configured)¦maxRows:500
maxColumns¦Maximum visible/exported columns; no silently clipped columns by default.¦1000 (configured)¦maxColumns:20
maxCellLength¦Bound UTF-16 cell length including safety prefix; no splitting surrogate pair.¦32767 (configured)¦maxCellLength:100
limitMode¦reject by default or explicit truncate with report and status on save.¦reject¦limitMode:'truncate'
`;
for(const scope of ['GridCsvConfig','GridCsvOptions','CsvFormatOptions'])add(scope,csvFields);
for(const scope of ['GridCsvConfig','GridCsvOptions'])add(scope,`
allPages¦False current page/window; true local full or opt-in verified bounded remote full.¦false¦allPages:true
fileName¦Validated basename, .csv added if absent.¦Export.csv (configured)¦fileName:'orders.csv'
remoteAllLimit¦Required explicit opt-in 1–10000 for full remote record-paged verified read. Larger total rejects before network; no virtual/logical all.¦undefined¦remoteAllLimit:500
`);
add('CsvFormatOptions',`sanitizeFormulas¦Legacy data-cell-only alias for protection; headers stay safe.¦true¦sanitizeFormulas:true`);
add('GridCsvExportEvent',`limits¦Readonly pre-event native export limit counts (for deliberately truncated rows/columns/cells); callback-modified CSV may differ.¦¦console.log(event.limits)`);
add('CsvLimitReport',`
totalRows¦Original available records before export limits.
totalColumns¦Original visible/exported field count before limits.
exportedRows¦Actual rows encoded.
exportedColumns¦Actual columns encoded.
omittedRows¦Rows deliberately clipped by limitMode truncate.
omittedColumns¦Columns deliberately clipped by limitMode truncate.
truncatedCells¦Header and data cells deliberately shortened, including safety prefix length.
`);
add('CsvResult',`csv¦Quoted and escaped CSV string.
limits¦Pre-customization immutable limit report.`);
add('CsvColumn',`field¦Native safe record path.
title¦Header title; fallback field.
hidden¦Excluded when true.`);
add('Functions',`toCsvWithReport¦Pure reusable CSV encoder with exact native report. No DOM, downloads or external request.¦¦const {csv,limits}=toCsvWithReport(rows,['id','name'],{maxRows:100,limitMode:'truncate'});`);


// Alpha.132 native grouping configuration and verified conventional footers.
specs.find(c=>c.id==='grid').types.push('GridGroupableOptions','GridGroupSortOptions','GridGroupMessages','GridColumnGroupableOptions','GridGroupAggregateName','GridGroupFooterContext','GridGroupFooterTemplate');
Object.assign(typeDesc,{GridGroupableOptions:'Native grouping configuration; object enables panel and opt-in conventional verified footer rows. Opt-in sticky headers and verified footers for conventional record-page groups. No custom comparator or logical/virtual/stacked sticky group mode.',GridGroupSortOptions:'Serializable direction when creating a new group from UI.',GridGroupMessages:'Literal grouping panel and footer labels. No HTML.',GridColumnGroupableOptions:'Per-leaf grouping and direction override.',GridGroupAggregateName:'Five typed DataSource aggregate names.',GridGroupFooterContext:'Detached full-group verified context for a native column footer. No raw unseen records.',GridGroupFooterTemplate:'Literal string or synchronous detached same-document Node callback.'});
add('GridGroupableOptions',`enabled¦Enable Grid grouping actions; false preserves caller-owned groups without further UI grouping.¦true¦enabled:true
sort¦Default direction only for newly created UI group, not existing descriptors.¦asc¦sort:{dir:'desc'}
messages¦Override grouping panel and footer labels.¦Vietnamese defaults¦messages:{empty:'Kéo cột vào đây'}
footer¦Opt-in conventional group footer with complete filtered-group summary. Not virtual, logical paging, or stacked.¦false, or true for showFooter when omitted¦footer:true
showFooter¦Retain the matching group's verified footer during its collapse; parent collapse hides child groups.¦false¦showFooter:true
stickyHeaders¦Pin real nested header rows within their own current rendered group segment. Conventional nonvirtual columns; at most four pinned depths and 4,096 groups. No additional reads.¦false¦stickyHeaders:true
stickyFooters¦Pin verified group footers inside their own rendered segment; requires footer:true or column footer template. Bounded by available viewport and group depth. No page-only sums.¦false¦stickyFooters:true`);
add('GridGroupSortOptions',`dir¦Serializable ascending/descending direction.¦asc¦dir:'desc'`);
add('GridColumnGroupableOptions',`enabled¦Permit this leaf to create a group; does not change its aggregate availability.¦true¦enabled:false
sort¦Per-column direction wins over Grid groupable.sort.¦Grid direction¦sort:{dir:'asc'}`);
add('GridGroupMessages',`empty¦Literal empty group panel hint.¦Kéo tiêu đề cột vào đây hoặc chọn cột¦empty:'Kéo để nhóm'
caption¦Panel caption.¦Nhóm theo¦caption:'Gom nhóm'
add¦Group chooser button label.¦Thêm nhóm¦add:'Nhóm mới'
remove¦Remove action text (group title appended in panel).¦Bỏ nhóm¦remove:'Xóa nhóm'
footer¦Default group-footer label.¦Tổng nhóm¦footer:'Cộng nhóm'`);
add('GridColumn',`aggregates¦Validated unique count/sum/average/min/max names; applied to all new UI group descriptors. Existing/programmatic groups unchanged; no page sums.¦undefined¦aggregates:['count','sum']
groupFooterTemplate¦Native conventional footer template for this column; literal string or synchronous detached Node callback from verified full-group metadata. No HTML/template evaluation.¦undefined¦groupFooterTemplate:ctx=>String(ctx.values.sum??'—')`);
resultScopes.add('GridGroupFooterContext');
add('GridGroupFooterContext',`path¦Detached typed whole group path (including nested levels).¦¦ctx.path
count¦Verified full filtered group record count, not page segment length.¦¦ctx.count
field¦Column field receiving the template.¦¦ctx.field
aggregates¦Detached requested verified values for all configured fields at this level.¦¦ctx.aggregates
values¦Requested verified metrics of this exact column; missing key if not requested.¦¦ctx.values.sum
collapsed¦True when own group is collapsed and footer retained.¦¦ctx.collapsed`);

// Alpha.148 whole-group label and aligned native group-header cells.
specs.find(c=>c.id==='grid').types.push('GridGroupHeaderContext','GridGroupHeaderTemplate');
Object.assign(typeDesc,{GridGroupHeaderContext:'Detached typed verified whole-group header context. No raw or unbounded records, aggregates only from this group descriptor.',GridGroupHeaderTemplate:'Literal text or synchronous bounded inert detached native DOM formatting callback.'});
resultScopes.add('GridGroupHeaderContext');
add('GridColumn',`groupHeaderTemplate¦Template of the actual grouping field beside the real toggle, even when the field is hidden. Wins over first visible column template. Verified whole-group metadata.¦undefined¦groupHeaderTemplate:ctx=>String(ctx.value)+' ('+ctx.count+')'
groupHeaderColumnTemplate¦Column-aligned native group header summary. Follows hidden/pinned/reordered leaves; first visible column uses groupHeaderTemplate first. Conventional and ordinary logical nonvirtual columns only, no stacked/virtual/stickyHeaders.¦undefined¦groupHeaderColumnTemplate:ctx=>String(ctx.values.sum??'—')`);
add('GridGroupHeaderContext',`kind¦Whether this is the active field group template or a column-aligned summary.¦¦ctx.kind
path¦Detached typed complete group path.¦¦ctx.path
field¦Actual active group descriptor field.¦¦ctx.field
value¦Actual typed value of that group.¦¦ctx.value
columnField¦Field that declares this template, not necessarily the grouped field.¦¦ctx.columnField
depth¦Zero-based group level.¦¦ctx.depth
count¦Verified whole filtered group record count.¦¦ctx.count
aggregates¦Detached verified requested metrics for this group level; never current page substituted.¦¦ctx.aggregates
values¦Metrics requested for the declaring column; missing if not requested.¦¦ctx.values.sum
collapsed¦Whether this group is currently collapsed.¦¦ctx.collapsed`);

// Alpha.136 first-party optional report registration; core stays import-free.
add('Grid',`saveAsExcel¦Actual XLSX via registered first-party Reports; current page by default, explicit bounded all remote, local all or selection. One cancellable native event; returns bytes.¦page¦const detach=enableGridReports(grid); await grid.saveAsExcel({allPages:true,remoteAllLimit:500});¦No implicit report engine load, proxy or unbounded remote read.
saveAsPDF¦Actual PDF via optional registered Reports. Returns the exact promise exposed in pdfExport, with guarded download/veto.¦page¦await grid.saveAsPDF({scope:'page',fileName:'orders.pdf'});¦Native PDF, no Kendo Drawing Group or per-page progress.
registerReportExports¦Internal first-party optional report bridge; returns scoped unregister; prefer enableGridReports(grid) imported from /reports.¦undefined¦const detach=enableGridReports(grid);
withReportData¦Guarded native report snapshot callback for the separately loaded Reports entry; rejects stale read before event or final download. Not a network client by itself.¦page¦await grid.saveAsExcel({scope:'all',remoteAllLimit:1000});`);
add('GridOptions',`excel¦First-party optional XLSX configuration snapshot. Shared GridReportConfig plus ExcelOptions.¦page¦excel:{fileName:'orders.xlsx',allPages:true,remoteAllLimit:500}
pdf¦First-party optional PDF configuration snapshot. Shared GridReportConfig plus PdfOptions.¦page¦pdf:{fileName:'orders.pdf',allPages:false,title:'Đơn hàng'}
excelExport¦Canonical native XLSX event, sender and this Grid; mutable detached rows/columns/options, synchronous cancel via preventDefault/false. Alias onExcelExport; choose one.¦¦excelExport(e){e.options.sheetName='Orders'}
pdfExport¦Canonical native PDF event, sender and this Grid, exact completion Promise and detached payload; veto download. Alias onPdfExport; choose one.¦¦pdfExport(e){e.promise?.then(bytes=>console.log(bytes.length),error=>console.error(error))}`);

// Alpha.137 application-owned event stream, authoritative ordinary server-page invalidation.
specs.find(c=>c.id==='datasource').types.push('DataPushSubscription','DataPushSubscribe','DataPushOptions','DataPushState','DataPushDelta');
Object.assign(typeDesc,{DataPushSubscription:'App-owned connection lifecycle; default invalidate only or explicit revision-mode apply of authenticated committed complete deltas. Use signal to cancel setup.',DataPushSubscribe:'Synchronous subscription factory returning void or one cleanup function. Connection/auth/reconnect belong to the app.',DataPushOptions:'Default ordinary page invalidation or explicit complete all-client revision mode; bounded debounce/max wait and detached push state callback.',DataPushDelta:'Typed authoritative create/update/destroy/insert/move event with exact complete revision pair; false from apply means only coalesced invalidation, never guessed records.',DataPushState:'Detached status, pending indication and attempted refresh count; no record mutation receipt.'});
add('DataTransport',`push¦Optional application-owned SSE/WebSocket subscription. Default ordinary page invalidation or explicit complete all-client revision mode; exact delta or coalesced authoritative read. Start after first verified read. No mutation or new implicit endpoint.¦undefined¦push:{subscribe:ctx=>{const s=new EventSource('/api/changes');s.onmessage=ctx.invalidate;return ()=>s.close()},debounceMs:250}`);
add('DataPushSubscription',`signal¦Aborted at source disposal or failed subscription initialization. App must stop background connection setup.¦¦ctx.signal
invalidate¦Schedule a coalesced authoritative read after committed server change or reconnection. No payload; never change records directly.¦¦ctx.invalidate()
error¦Report connection failure; app owns recovery.¦¦ctx.error(new Error('Disconnected'))
apply¦Try exact complete revision delta; true only when committed, otherwise coalesced invalidation (disposed no action). Default ordinary page mode never guesses affected records.¦¦await ctx.apply({kind:'update',rows:{id:1,amount:50},revision:{baseRevision:'r1',revision:'r2'}})`);
add('DataPushOptions',`subscribe¦One synchronous subscription factory after first verified read; return cleanup or void.¦¦subscribe:ctx=>{const s=new EventSource('/api/changes');s.onmessage=ctx.invalidate;return ()=>s.close()}
mode¦Default invalidate for ordinary pages; revision only for fully verified bounded all-client scope.¦invalidate¦mode:'revision'
debounceMs¦Quiet time and minimum spacing between automatic refresh starts, 100–5000ms.¦250¦debounceMs:250
maxWaitMs¦Maximum coalescing delay while eligible, between debounceMs and 30000ms.¦max(1200,debounceMs)¦maxWaitMs:1200
onStateChange¦Detached state callback; not a data or provider mutation event.¦undefined¦onStateChange:s=>console.log(s.phase)`);
resultScopes.add('DataPushState');
add('DataPushState',`phase¦disabled / waiting / idle / pending / paused / refreshing / error / disposed.
pending¦Server invalidation not yet covered by a verified current read.
refreshes¦Number of attempted auto-refresh cycles, not necessarily HTTP calls. Last-page correction can perform an additional read.
error¦Bounded plain connection or read failure message.`);
add('DataSource',`remotePushEnabled¦Read-only opt-in transport.push state.¦false¦ds.remotePushEnabled
getPushState¦Detached current subscription/refresh status.¦¦console.log(ds.getPushState())
holdPush¦Defer automatic push refresh while external editor owns an unsaved draft; returns idempotent release callback. Reject hold during active refresh; ordinary explicit reads not blocked.¦¦const release=ds.holdPush(); release();
retryPush¦Explicit retry for a pending invalidation after failure. No implicit connection recreation or write.¦¦ds.retryPush()
isPushRefreshing¦True during an active push refresh cycle; external editors can avoid starting then.¦false¦ds.isPushRefreshing()`);

// Alpha.138 documented native number-format grammar and exact shared Grid filters.
specs.find(c=>c.id==='numerictextbox').types.push('NumericDisplayOptions');
specs.find(c=>c.id==='grid').types.push('GridNumericFilterOptions');
Object.assign(typeDesc,{NumericDisplayOptions:'Pure formatter configuration: original n/f/c/p/e, authored bounded custom display grammar, Intl culture and explicit currency. No editing or value mutation.',GridNumericFilterOptions:'Independent native exact number filter options for row/menu; never rounds/truncates/clamps a raw threshold or scaled edit.'});
add('NumericTextBoxOptions',`rejectRoundedInput¦Opt-in exact raw threshold; rejects any quotient/step/value requiring rounding or truncation to raw precision. Used by Grid numericFilter; normal widget behavior unchanged.¦false¦rejectRoundedInput:true`);
add('NumericDisplayOptions',`format¦Standard n/f/c/p/e/E or validated custom placeholder/section pattern. No arbitrary executable format.¦locale default¦format:'#,##0.00;(#,##0.00)'
decimals¦Fallback standard display precision only, 0–12. Custom and explicit precision may show up to 100 digits independently.¦2¦decimals:3
culture¦Intl.NumberFormat locale for digits, separators, group sizes, signs and symbols.¦vi-VN¦culture:'de-DE'
currency¦Explicit ISO alpha-3 currency for active $ or c.¦undefined¦currency:'EUR'
useGrouping¦Ordinary standard default, or false to suppress commas declared by a custom pattern. Does not add group placeholders to custom text.¦true¦useGrouping:false`);
add('Functions',`createNumericFormatter¦Compile validated display grammar once for reusable pure Grid column callbacks. Takes finite safe Number, returns literal text. No parsing, DOM, mutation or network.¦¦const money=createNumericFormatter({format:'#,##0.00;(#,##0.00)',culture:'vi-VN'}); console.log(money(-12.345));`);
add('GridColumn',`numericFilter¦Independent native NumericTextBox for row/menu conditions, exact raw number only. Optional locale, display pattern, factor and precision; rejects invalid/rounded input, preserves incompatible existing threshold until explicit replacement/clear.¦undefined¦numericFilter:{format:'0.00%',culture:'vi-VN',factor:100,decimals:4,step:.0001}`);

// Alpha.139 shared interactive adornment contracts with independent DOM ownership.
for(const c of specs.filter(x=>['numerictextbox','dropdownlist','multiselect','autocomplete','combobox'].includes(x.id)))c.types.push('InputAdornment','InputAdornmentHtml','InputAdornmentContext','InputAdornmentState','InputAdornmentIcon','InputAdornmentIconName');
Object.assign(typeDesc,{InputAdornment:'Shared prefix/suffix option with decorative literal text/clone, original SVG icon and explicit app-owned interactive DOM factory.',InputAdornmentContext:'Frozen factory context: side, once-aborted native signal, detached state and own(widget) for newly created detached native children.',InputAdornmentState:'Effective parent disabled/readonly state, detached and immutable.',InputAdornmentHtml:'Single own html string property; explicit bounded structural markup descriptor.',InputAdornmentIcon:'Original icon name or supported descriptor with outline/solid/duotone, bounded decorative SVG DOM Node or literal SVG snippet.',InputAdornmentIconName:'Twelve native original icon names, no Kendo icon registry.'});
const adornmentMembers=`text¦Literal text only; not HTML. Cannot combine with render.¦undefined¦text:'kg'
icon¦Native original name, outline/solid/duotone descriptor, validated SVG DOM clone or bounded literal SVG snippet.¦undefined¦icon:{name:'gear',variant:'duotone'}
template¦Text, Node, explicit html descriptor or callback returning one of these; cloned and inert, no interactive listener transfer.¦undefined¦template:()=>document.createTextNode('USD')
templateMode¦Explicit bounded HTML migration for a string or callback-string; default text remains literal, incompatible with htmlTemplate or render.¦text¦templateMode:'html'
separator¦Native border between adornment and parent value input.¦true¦separator:false
render¦Explicit trusted app-owned synchronous fresh native DOM factory. Context supplies AbortSignal, getState and own(widget); owned child state, popup, form isolation and cleanup. Never executes HTML.¦undefined¦render:ctx=>{const b=document.createElement('button');b.type='button';b.textContent='Xem';b.addEventListener('click',()=>console.log('Xem'),{signal:ctx.signal});return b}`;
for(const name of ['InputAdornment','ChoiceAdornment','NumericAdornment'])add(name,adornmentMembers);
add('InputAdornmentHtml',"html¦Bounded structural HTML, validated without executable expressions or external assets.¦required¦html:'<strong>kg</strong>'");
add('InputAdornmentContext',`side¦Prefix or suffix position.
signal¦Native AbortSignal, aborted once on construction failure or owner disposal.
getState¦Frozen detached effective parent state; does not mutate owner.
own¦Only during render; transfer newly created detached native widget whose element belongs to returned DOM. Inherits parent state; disposed once.`);
add('InputAdornmentState',`disabled¦Parent is effectively disabled.
readonly¦Parent is effectively readonly.`);

// Alpha.149 explicit native typed field-value ComboBox, original text mode unchanged.
const fieldComboSpec=specs.find(c=>c.id==='combobox');
fieldComboSpec.option.push('ComboBoxFieldOptions');fieldComboSpec.types.push('ComboBoxFieldState');
fieldComboSpec.summary='ComboBox text mặc định hoặc opt-in ID typed độc lập với text, exact verified local/paged ID and model.';
fieldComboSpec.init="const widget=createComboBox('#product',{valueMode:'field',items:[{value:0,label:'Trà sen'},{value:'0',label:'Trà sen'}],value:0,name:'productId'});";
typeDesc.ComboBoxFieldState='Detached native typed-value snapshot; a provisional label or custom text is never a fake selected record.';
resultScopes.add('ComboBoxFieldState');
add('ComboBoxOptions',`valueMode¦Default legacy text mode. For independent typed ID/value and displayed text, use ComboBoxFieldOptions with explicit valueMode:'field'.¦text¦valueMode:'text'`);
add('ComboBoxFieldOptions',`valueMode¦Explicit field mode returns ChoiceWidget<ChoiceValue|null>, without changing existing text defaults.¦required¦valueMode:'field'
value¦Verified typed ID, 0 and '' valid; null explicitly clears. Unloaded ID requires explicit paged.resolveValues or verifyInitialValue.¦null¦value:0
verifyInitialValue¦Enable verified initial ID; await whenInitialSelection, pending selection remains null.¦false¦verifyInitialValue:true
index¦Optional initial index when explicit value is omitted; same verified local/bounded paging semantics.¦-1¦index:1
text¦Initial custom text or provisional display for an unresolved explicit ID; never a fake value.¦undefined¦text:'Đang xác minh…'
syncValueAndText¦True commits custom text as scalar string; false retains custom text with null value. Neither creates selected record.¦true¦syncValueAndText:false
name¦Optional native hidden form field; null, pending, disabled, composing or uncommitted draft omitted.¦undefined¦name:'productId'
change¦Native canonical actual typed value/text/selected ID transitions, silent setters.¦undefined¦change:e=>console.log(e.value,e.text)
onChange¦Typed value first argument and committed native event. Preserve legacy text mode separately.¦undefined¦onChange:(value,event)=>console.log(value,event.text)`);
add('ComboBoxFieldState',`kind¦Selected, custom, empty or pending; only selected has verified data identity.¦¦state.kind
value¦Committed typed scalar or null.¦¦state.value
text¦Committed displayed label or custom text; pending is provisional.¦¦state.text
dataValue¦Exact verified selected ID, including empty string or numeric zero. Missing for custom, empty or pending.¦¦state.dataValue
pendingValue¦Requested but not yet verified startup ID. Never a submitted value.¦¦state.pendingValue`);
add('ChoiceWidget',`getFieldValueState¦For ComboBox valueMode:'field' only; returns detached typed identity/text state.¦¦console.log(widget.getFieldValueState());
setVerifiedValue¦Mapped ComboBox or DropDownList only: explicit bounded first-page prefetch, widget filter reset, exact typed silent selection.¦¦await widget.setVerifiedValue(98765);
setFieldValue¦For mapped ComboBox only; silent exact known ID or one bounded explicit resolver call with typed ID, scope/abort fences. False if missing, malformed, cancelled or stale.¦¦await widget.setFieldValue(98765);`);

// Alpha.151 per-instance two-digit Gregorian year window.
add('DateOptions',`referenceDate¦Detached Gregorian anchor for omitted year/month in partial date patterns; current committed Date takes precedence.¦undefined¦referenceDate:new Date(2028,0,1)
twoDigitYearMax¦Inclusive end of a 100-year Gregorian input window, integer 100–9999. Visible yy retains actual full existing year on user date edits; explicit yyyy/canonical Date changes century.¦2029¦twoDigitYearMax:2099`);
add('GridDateInputOptions',`referenceDate¦Detached Gregorian anchor for partial date input; exact current record still takes precedence.¦undefined¦referenceDate:new Date(2028,0,1)
twoDigitYearMax¦Independent dateEditor/dateFilter year window; valid typed Date only, no silent century conversion for unchanged input.¦2029¦twoDigitYearMax:2099`);

// Alpha.152 explicit own-path schema aliases, caller-owned transport mappers.
add('DataField',`from¦Explicit top-level model field alias from a safe own enumerable wire path (max256 chars/8 levels); normalize before validation, reject canonical conflicts and preserve other fields. No automatic transport rewrite.¦undefined¦from:'profile.name'`);
add('RecordSchema',`toWireRecord¦Return detached explicit wire DTO from supplied canonical partial record only. Reject raw alias conflicts, unsafe/cyclic own data, and do not generate defaults or perform network I/O.¦¦schema.toWireRecord({customer:'An'});
toWireQuery¦Map canonical sort/filter/group/aggregate descriptor field names to wire paths; detached typed values, unchanged offset/take, no request.¦¦schema.toWireQuery(ds.query);`);
add('DataSource',`toWireRecord¦Explicit caller-owned transport DTO helper, map only supplied canonical fields through configured schema, never alter stored rows/request IDs/receipts or perform writes.¦¦ds.toWireRecord({customer:'An'});
toWireQuery¦Map typed named query descriptors using configured schema; current canonical query is default. No data source mutation/read.¦ds.query¦ds.toWireQuery();`);

// Alpha.153 native tabbed/modern column views, global toolbar actions.
add('GridColumnMenuOptions',`componentType¦Classic keeps prior menu, modern refines compact actions, tabbed splits available actions/filter/columns with keyboard and adaptive touch views.¦classic¦componentType:'tabbed'
autoSize¦Opt-in bulk and individual menu fit using actual verified rendered columns. Hidden/nonresizable excluded; no fetch-all. Legacy classic individual remains on when omitted, tabbed defaults off.¦false for bulk¦autoSize:true
clearAllFilters¦Opt-in global toolbar clear of this Grid's owned column filters/distinct/search only; keeps external DataSource base exactly, honors per-field veto, cancels debounce.¦false¦clearAllFilters:true`);
add('GridColumnMenuMessages',`autoSizeAllColumns¦Literal label for bulk loaded column fit.¦Tự vừa tất cả cột¦autoSizeAllColumns:'Vừa tất cả'
clearAllFilters¦Literal global owned filter clear label; app base filter retained.¦Xóa bộ lọc bảng¦clearAllFilters:'Xóa lọc'
actions¦Tab label for column actions.¦Thao tác¦actions:'Tùy chọn'`);

for(const c of specs.filter(c=>["datepicker","datetimepicker","grid"].includes(c.id)))c.types.push("DateFooterActions","DateFooterAction");
typeDesc.DateFooterAction="Exactly one of days (relative to local today, ±3660), date (calendar day), clear:true, plus plain text label.";
add("DateFooterActions",`actions¦1–8 detached native calendar shortcut action records.¦¦actions:[{label:"Tomorrow",days:1}]`);
add("GridDateInputOptions",`footer¦Shared plain-data native calendar shortcuts or legacy boolean/text; no callback in Grid config.¦true¦footer:{actions:[{label:"Today",days:0}]}`);

for(const c of specs.filter(c=>["dropdownlist","multiselect","autocomplete","combobox"].includes(c.id)))c.types.push("ChoiceItemTemplateContext","ChoiceItemTemplate","ChoiceItemPresentationTemplate","ChoiceRecordPresentation","ChoiceRecordReadOptions","ChoiceModelReadOptions","ChoiceRawReadOptions","ChoiceRawRecord","NativeModelHandle");
typeDesc.ChoiceItemTemplate="Callback receives detached projected Choice plus explicit record/template context.";
typeDesc.ChoiceItemPresentationTemplate="Direct literal, inert Node, explicit safe HTML, projected callback or raw data item presentation.";
typeDesc.ChoiceRecordPresentation="Explicit raw record mode, detached verified data item; requires record retention. HTML or raw renderer, never guessed unresolved data.";
add("ChoiceItemTemplateContext",`sender¦Actual native widget.
kind¦option or tag.
record¦Detached raw mapped record when explicitly retained and verified, otherwise undefined.
data¦Exact detached raw object/primitive/native projected record when available; undefined for unresolved or opted-out mapped data.
index¦Current result index (global remote offset) or selected tag order.
selected¦Current selection state.
disabled¦Current option availability including selection cap.`);

add('GridEditOptions',`
confirmation¦Xác nhận xóa: true mặc định, false bỏ xác nhận ban đầu, text hoặc callback row tách biệt.¦true¦confirmation:row=>'Xóa '+row.name+'?'¦Không render HTML; onRemove và mutation vẫn kiểm tra.
confirmDelete¦Nhãn nút xác nhận xóa.¦Xóa¦confirmDelete:'Đồng ý xóa'
cancelDelete¦Nhãn nút giữ lại.¦Hủy¦cancelDelete:'Giữ lại'
`);

typeDesc.ChoiceRawRecord='Actual native primitive source item, canonical Choice record or explicitly retained mapped raw object.';
typeDesc.ChoiceRawReadOptions='Explicit raw migration mode, detached object or actual primitive.';
typeDesc.ChoiceModelReadOptions='Source-owned model only with exact membership and verified remote revision.';
add('ChoiceRawReadOptions',`raw¦Literal true; actual source raw item(s), no fetch.¦¦raw:true`);
add('ChoiceModelReadOptions',`model¦Literal true; only verified source-owned model.¦¦model:true`);
add('ChoiceWidget',`getRecordModel¦Native source-owned model for retained current record; remote proof requires authoritative revision and loaded committed page membership, otherwise undefined. No HTTP lookup.¦¦widget.getRecordModel(1)`);
add('ChoiceRecordReadOptions',`record¦True để đọc record gốc đã xác minh; không fetch.¦true¦{record:true}`);

add('GridEditOptions',`
readonly¦Khóa sửa native ban đầu, mở bằng enableEditing; UI và API Grid đều bị chặn.¦false¦readonly:true
update¦Cho phép sửa bản ghi/ô và replace paste/fill.¦true¦update:false
destroy¦Cho phép xóa qua Grid.¦true¦destroy:false
`);

add('PopupAdjustSize',`width¦Trailing horizontal margin on explicit fit axis.¦0
height¦Trailing vertical margin on explicit fit axis.¦0`);

add('ChoiceOptions',`unfilteredSearch¦Explicit none-mode prefix migration for DropDownList and ComboBox; search/select or highlight actual options without filtering, complete local/callback and verified bounded page/range via locatePrefix; keep legacy loaded behavior by default.¦loaded¦filter:'none',unfilteredSearch:'prefix'`);

add('ChoicePageOptions',`locatePrefix¦Caller-owned first enabled prefix locator in exact unfiltered revision and scope. Returns index/revision and verifies actual bounded unfiltered ordinary or logical range page before moving or committing.¦¦locatePrefix:async(prefix,q,s)=>({index:null,revision:q.revision})`);
add('ChoiceDataSourcePaging',`locatePrefix¦Same revision-scoped first enabled prefix contract for the native remote DataSource adapter.¦¦locatePrefix:async(prefix,q,s)=>({index:null,revision:q.revision})`);

for(const c of specs.filter(c=>['datepicker','datetimepicker','grid'].includes(c.id)))c.types.push('DateFooterStaticTemplate','DateFooterContext','DateFooterTemplate');
typeDesc.DateFooterStaticTemplate='Static safe native footer HTML alias or explicit text/HTML mode; supported in detached Grid presets.';
typeDesc.DateFooterTemplate='Static or callback safe native calendar Today button presentation; legacy literal strings and actions remain.';
add('DateFooterContext',`year¦Detached local today year.
month¦One-based local today month.
day¦Local today day.
weekday¦Sunday-based local weekday 0–6.
iso¦Local civil YYYY-MM-DD.
formatted¦Today label in active date format.
available¦Today is selectable within native date bounds.`);

for(const c of specs.filter(c=>['datepicker','datetimepicker','grid'].includes(c.id)))c.types.push('CalendarStaticTemplates');
// The date widgets already register CalendarCell and CalendarWeek above.
specs.find(c=>c.id==='grid').types.push('CalendarCell','CalendarWeek');
add('CalendarStaticTemplates',`cellMode¦Native range or legacy adjacent-month slot routing.¦range for direct string/mode migration
templateMode¦Explicit text or safe structural HTML for direct slots.¦text¦templateMode:'html'
content¦In-range native cell static template.¦day number
empty¦Out-of-range template; blank in explicit range mode.¦
weekNumber¦Native week-number cell static template.
html¦Legacy safe HTML per-slot alias.`);
add('CalendarCell',`dates¦Detached special Date list, cloned on access; max 10000.
datesCount¦Count of supplied special dates.
iso¦Local civil ISO date.
year¦Civil year.
month¦One-based month.
weekday¦Sunday-based 0–6.`);
add('CalendarWeek',`currentDate¦Detached first displayed date of the week row.
currentDateIso¦Local civil ISO first date.
weekNumber¦Calculated ISO week number.`);

add('ChoiceHtmlPresentation',`html¦Explicit bounded structural HTML, no scripts, assets or executable expressions.`);
add('ChoiceGroupTemplateContext',`group¦Exact typed group scalar.
label¦Native fallback group label.
kind¦Ordinary group/boundary or fixed current group.`);

specs.find(c=>c.id==='multiselect').types.push('ChoiceTagSummaryContext','ChoiceTagSummaryTemplate','ChoiceTagPresentation','ChoiceTagPresentationTemplate');
Object.assign(typeDesc,{ChoiceTagSummaryContext:'Exact selected values and lazy detached dataItems, verified currentTotal and scope maxTotal.',ChoiceTagSummaryTemplate:'Literal/inert Node/explicit HTML or callback with complete native single-tag context.',ChoiceTagPresentation:'Explicit single summary template plus optional multiple per-item presentation.',ChoiceTagPresentationTemplate:'Native per-item template or explicit single summary.',ChoiceDataPresentation:'Explicit raw data descriptor with one safe HTML or detached-data renderer; no fabricated unresolved row.'});
add('ChoiceTagSummaryContext',`values¦Frozen exact selected IDs in selection order.
dataItems¦Lazy detached selected raw objects/primitives/projected items; unresolved positions undefined.
currentTotal¦Verified current total; filtered remote loaded view count, null until verified.
maxTotal¦Maximum verified total reached in current source/cascade scope.
resolvedCount¦Number of selected items with verified raw data.
selectionCount¦Exact selected IDs count.`);
add('ChoiceTagPresentation',`single¦Explicit single summary template, used while collapsed.
multiple¦Optional native expanded individual tag renderer.`);
add('ChoiceValueTemplateContext',`data¦Actual detached raw item/primitive or label when known; undefined if unresolved.`);

// Alpha.243: actual unbound leading control column migration.
specs.find(c=>c.id==='grid').types.push('GridDetailColumn','GridCheckboxColumn','GridPinColumn','GridCheckboxSelectionIntent');
Object.assign(typeDesc,{GridDetailColumn:'Unbound leading native detail column; requires detailTemplate and nonvirtual mode.',GridCheckboxColumn:'Unbound leading native checkbox column; enables multiple row selection with exact typed identity.',GridPinColumn:'Unbound leading native pin column; requires pinnable and scrollable flat nonvirtual Grid.',GridCheckboxSelectionIntent:'Real input, checked state, exact typed affected IDs and row/page/window scope for native selection events.'});
for(const [type,key] of [['GridDetailColumn','detail'],['GridCheckboxColumn','selectable'],['GridPinColumn','pinnable']])add(type,`${key}¦True selects this unique leading unbound control. No fake data field.¦required¦${key}:true\nwidth¦Nominal width 40–240px, responsive touch minimum.¦56 or 72¦width:56\ntitle¦Literal header label.¦default¦title:'Controls'`);
add('GridCheckboxSelectionIntent',`control¦Actual originating native checkbox input.
scope¦row, page or bounded verified mounted virtual window.
checked¦Requested checked state.
ids¦Exact detached typed IDs affected by this operation.`);

// Alpha.252 exact independent primary DateTime format.
typeDesc.DateTimeFormatMode='legacy (date-only format plus timeFormat) or projection (exact independent primary format, including anchored partial clocks and date-only).';
add('DateTimeOptions',`formatMode¦Opt-in exact primary projection preserving legacy default, strict anchor, exact UTC/offset, local popup independent.¦legacy¦formatMode:'projection'`);
add('GridDateInputOptions',`formatMode¦DateTime-only strict exact primary projection; same typed native parser and segment editor for filter/editor.¦legacy¦formatMode:'projection'`);
