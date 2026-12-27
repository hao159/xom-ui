import {parseDeclarations,splitMembers,matching} from './declarations.mjs';

const descriptions=Object.create(null), samples=Object.create(null), defaults=Object.create(null), remarks=Object.create(null);
function entries(target,scope,lines){
  for(const line of lines.trim().split('\n')){const [key,...rest]=line.split('|');if(rest.length)target[scope+'.'+key.trim()]=rest.join('|').trim()}
}
const d=(scope,lines)=>entries(descriptions,scope,lines);
const s=(scope,lines)=>entries(samples,scope,lines);
const v=(scope,lines)=>entries(defaults,scope,lines);
const r=(scope,lines)=>entries(remarks,scope,lines);
d('GridOptions',`
dataSource|Nguồn dữ liệu: mảng, cấu hình Core DataSource hoặc một instance đã tạo. Instance dùng chung được giữ nguyên danh tính.
autoBind|Tự đọc dữ liệu lúc khởi tạo. false giữ trạng thái chưa tải cho đến khi gọi dataSource.read().
columns|Danh sách cột; hỗ trợ tên field, cấu hình cột và tiêu đề nhiều cấp. Nếu để trống Grid suy luận từ dữ liệu.
height|Chiều cao Grid (px nếu là số, hoặc chuỗi CSS). Virtual scrolling cần chiều cao hữu hạn.
width|Chiều rộng Grid, số tính bằng px hoặc chuỗi CSS.
pageable|Bật thanh phân trang; cấu hình nút, nhập số trang, số dòng mỗi trang và nhãn.
sortable|Bật sắp xếp tiêu đề; single, multiple hoặc mixed; có thể cho bỏ sắp xếp.
filterable|Bật lọc theo dòng, menu hoặc cả hai. Cấu hình toán tử, debounce và gợi ý.
filterMaxSuggestions|Giới hạn số gợi ý nếu không đặt riêng theo cột.
groupable|Bật kéo cột vào vùng nhóm và thao tác nhóm từ menu.
columnMenu|Bật menu cột có nhóm chức năng, lọc, ẩn/hiện và các thao tác cột được phép.
resizable|Bật co giãn cột hoặc cấu hình co giãn cả hàng; hàng virtual phải có chiều cao cố định.
reorderable|Bật kéo đổi vị trí cột.
scrollable|Bật vùng cuộn; virtual có chế độ local, remote flat hoặc remote grouped.
selectable|Chọn hàng hoặc ô, một hay nhiều. Hỗ trợ thao tác chuột và phím.
persistSelection|Giữ khóa chọn qua page/filter khi có schema.model.id duy nhất, ổn định.
navigatable|Bật điều hướng bàn phím, focus ô và thao tác phím.
editable|Cho phép nhập liệu inline, popup hoặc incell. Có thể khóa create/update/destroy.
gridState|Khôi phục trạng thái Grid đã lưu bởi getOptions(), bao gồm chiều rộng và vị trí virtual.
noRecords|Tùy chỉnh thẻ trạng thái không có dữ liệu, không kết quả, lỗi hoặc tải. false chỉ ẩn zero-result xác nhận.
toolbar|Nút thao tác trên Grid: create/save/cancel, search, excel/pdf/csv hoặc command do app cung cấp.
search|Chỉ định các trường/tìm kiếm toàn Grid và delay; tách khỏi bộ lọc cột.
messages|Ghi đè nhãn Grid bằng chuỗi của ứng dụng.
excel|Tùy chọn xuất dữ liệu định dạng XLSX.
pdf|Tùy chọn xuất bảng dữ liệu PDF.
csv|Tùy chọn xuất CSV, bao gồm phân cách cột.
exportMaxRows|Số dòng lớn nhất cho yêu cầu xuất toàn bộ. Không ghi file thiếu khi server trả không đủ.
detailTemplate|Nội dung hàng chi tiết của bản ghi; có thể trả DOM từ callback.
rowClass|Tên lớp CSS gắn theo hàng, hoặc hàm lấy model.
allowUnsafeHtml|Cho phép nội dung HTML thô trong template. Chỉ bật với mã/markup đã tin cậy.
ariaLabel|Tên vùng Grid cho công nghệ hỗ trợ.
size|Mật độ Grid; small bật chế độ compact. Theme có hệ mật độ riêng.
filterMaxValues|Giới hạn lựa chọn distinct trong checkbox filter, tránh áp dụng tập giá trị bị cắt.
`);
v('GridOptions',`autoBind|true
scrollable|true
sortable|false
filterable|false
pageable|false
groupable|false
resizable|false
reorderable|false
selectable|false
editable|false
navigatable|false
dataSource|[]
allowUnsafeHtml|false
ariaLabel|Data grid
exportMaxRows|100000
filterMaxValues|2000
`);
s('GridOptions',`dataSource|[{id: 1, name: 'An'}]
autoBind|false
columns|[{field:'id', width: 90}, {field:'name', title:'Khách hàng'}]
height|420
width|'100%'
pageable|{pageSizes:[20,50,100], refresh:true}
sortable|{mode:'multiple', allowUnsort:true}
filterable|{mode:'menu', extra:true}
filterMaxSuggestions|30
groupable|true
columnMenu|true
resizable|{columns:true, rows:true}
reorderable|true
scrollable|{virtual:{rowHeight:36,overscan:6}}
selectable|'multiple,row'
persistSelection|true
navigatable|true
editable|{mode:'popup', confirmation:true}
gridState|{columnLayout:'fixed'}
noRecords|{title:'Chưa có đơn hàng',icon:'box'}
toolbar|['create','search','excel']
search|{fields:['name'],delay:300}
messages|{empty:'Chưa có dữ liệu',retry:'Thử lại'}
excel|{fileName:'bao-cao.xlsx',allPages:true}
pdf|{fileName:'bao-cao.pdf',landscape:true}
csv|{fileName:'bao-cao.csv',delimiter:';'}
exportMaxRows|50000
detailTemplate|model => { const span=document.createElement('span'); span.textContent=String(model.get('name')); return span; }
rowClass|model => model.get('amount') > 100000 ? 'high-value' : ''
allowUnsafeHtml|false
ariaLabel|'Danh sách đơn hàng'
size|'small'
filterMaxValues|1000
`);
r('GridOptions',`
filterable|Chọn mode:'row' hoặc 'menu' để chỉ có một hình thức lọc. 'menu, row' là chủ ý bật cả hai. Gợi ý widget và debounce lọc thật là hai cơ chế khác nhau.
scrollable|Không hỗ trợ column virtualization hay variable-height remote row. Chi tiết, chỉnh sửa và virtual không dùng chung; groupedRead là hợp đồng riêng.
persistSelection|Phải khai báo ID bằng schema.model.id; không phải chọn all server, và getSelectedData chỉ trả model có sẵn.
gridState|Không chụp trạng thái editor đang mở. Hàm callback, transport và template cần gắn lại sau JSON.
allowUnsafeHtml|Không đưa dữ liệu hoặc HTML từ người dùng vào template raw; DOM node do app trả về cũng được coi là tin cậy.
selectable|Chọn nhiều hàng không tự chọn các page chưa tải.
excel|Remote allPages đọc riêng có giới hạn; không áp dụng allPages với remote virtual.
pdf|PDF là dữ liệu bảng, không phải ảnh chụp hay DOM layout.
editable|Không bảo đảm rollback giao dịch nhiều bản ghi trên backend.
`);
d('GridColumn',`
field|Tên trường trên model; hỗ trợ đường dẫn lồng nhau an toàn.
title|Nhãn cột hiển thị thay cho tên field.
width|Chiều rộng cột ban đầu.
minResizableWidth|Giới hạn nhỏ nhất khi kéo cạnh cột.
maxResizableWidth|Giới hạn lớn nhất khi kéo cạnh cột.
hidden|Ẩn cột nhưng không xóa trường dữ liệu.
locked|Cột cố định bằng sticky về phía trái của cùng bảng.
lockable|Cho phép khóa/bỏ khóa cột qua thao tác người dùng.
menu|Có hiển thị menu trên cột này khi Grid bật columnMenu hay không.
sortable|Có cho sắp xếp cột này hay không.
filterable|Bật/tắt hoặc tùy chỉnh bộ lọc cho riêng cột.
groupable|Cho phép nhóm theo cột.
resizable|Cho phép thay đổi chiều rộng cột.
reorderable|Cho phép kéo đổi vị trí cột.
selectable|Cột checkbox lựa chọn hàng.
encoded|Giữ nội dung cell ở dạng text được encode mặc định.
format|Format giá trị thông qua Core culture, ví dụ '{0:n0}' hay '{0:dd/MM/yyyy}'.
template|Hiển thị body cell bằng nội suy tên trường hạn chế hoặc callback.
headerTemplate|Nội dung custom cho tiêu đề cột.
footerTemplate|Tổng toàn query nếu backend cung cấp serverAggregates đúng.
groupHeaderTemplate|Thay toàn bộ nhãn nhóm của cột được group.
groupHeaderColumnTemplate|Hiển thị số liệu riêng cột trong hàng header nhóm.
groupFooterTemplate|Hiển thị số liệu của nhóm trong hàng subtotal.
aggregates|Tên phép tổng hợp cần đưa vào descriptor nhóm do Grid tạo.
attributes|Thuộc tính HTML an toàn áp dụng trên ô dữ liệu; callback nhận model.
headerAttributes|Thuộc tính HTML an toàn áp dụng trên ô tiêu đề.
footerAttributes|Thuộc tính HTML an toàn áp dụng trên ô footer.
columns|Nhóm cột con để tạo header nhiều tầng.
command|Nút edit/destroy hoặc command tùy chỉnh.
editable|Điều kiện cho phép sửa field theo từng model.
editor|Tạo editor custom trong container (jQuery); nhận model, field, format và popupContainer.
editorOptions|Tùy chọn cho Core editor mặc định (DatePicker, DateTimePicker, DropDownList...). Custom editor ưu tiên hơn.
values|Danh sách khóa/nhãn cho editor và filter; giữ kiểu giá trị của model.
exportable|Bật/tắt xuất cột hoặc tùy theo Excel/PDF.
`);
s('GridColumn',`
field|'name'
title|'Khách hàng'
width|180
minResizableWidth|100
maxResizableWidth|500
hidden|true
locked|true
lockable|false
menu|false
sortable|false
filterable|{cell:{operator:'contains',debounce:400}}
groupable|false
resizable|false
reorderable|false
selectable|true
encoded|true
format|'{0:n0}'
template|'#: name #'
headerTemplate|'Tên khách'
footerTemplate|'Tổng: #: sum #'
groupHeaderTemplate|'Nhóm #: value #'
groupHeaderColumnTemplate|'Tổng: #: sum #'
groupFooterTemplate|'Tổng nhóm: #: sum #'
aggregates|['sum','count']
attributes|{class:'customer-cell','aria-label':'Khách hàng'}
headerAttributes|{class:'customer-heading'}
footerAttributes|{class:'total'}
columns|[{field:'id'},{field:'name'}]
command|['edit','destroy']
editable|model => !model.isNew()
editor|function(container, {field}) { $('<input>').attr('name',field).appendTo(container); }
editorOptions|{widget:'datetime',format:'dd/MM/yyyy HH:mm'}
values|[{text:'Mới',value:1},{text:'Xong',value:2}]
exportable|{excel:true,pdf:false}
`);
r('GridColumn',`template|Chỉ nội suy #: field # và #= field # dạng giới hạn; raw cần allowUnsafeHtml. Không chạy mã JavaScript trong chuỗi template.
encoded|An toàn mặc định; encoded:false không thay thế kiểm tra allowUnsafeHtml.
attributes|Chỉ cho class/title/role/align/tabindex/aria-*/data-*; không chấp nhận event/style tự do.
locked|Không phải layout split-pane, không hỗ trợ khóa phải.
editor|Popup Core custom cần popup:{appendTo: options.popupContainer} khi modal đang mở.
editorOptions|Không ghi đè DataSource của columns.values.
footerTemplate|Cấu hình aggregate trên DataSource; không tự lấy tổng của tập remote từ page hiện tại.
`);
d('GridPageable',`refresh|Nút làm mới.
pageSize|Kích thước trang cho Grid tạo nguồn dữ liệu.
pageSizes|Danh sách số dòng, tùy chọn all khi phù hợp.
buttonCount|Số nút trang hiển thị.
input|Cho nhập số trang.
numeric|Hiện nút trang dạng số.
previousNext|Điều hướng đầu/cuối/trước/sau.
info|Hiện thông tin phạm vi dữ liệu.
messages|Nhãn phân trang tùy chỉnh.
`);
s('GridPageable',`refresh|true
pageSize|20
pageSizes|[20,50,100]
buttonCount|5
input|true
numeric|true
previousNext|true
info|true
messages|{items:'dòng'}
`);
d('GridResizable',`columns|Cho co giãn cột.
rows|Cho co giãn hàng thường (không virtual).
minRowHeight|Chiều cao nhỏ nhất của hàng.
maxRowHeight|Chiều cao lớn nhất của hàng.
autoFitSampleRows|Số ô đã render tối đa được lấy mẫu cho auto-fit cột.
`);
s('GridResizable',`columns|true
rows|true
minRowHeight|28
maxRowHeight|160
autoFitSampleRows|500
`);
d('GridSearch',`fields|Các field tìm kiếm, có thể đặt operator riêng.
delay|Delay trước truy vấn tìm kiếm từ toolbar.
`);
s('GridSearch',`fields|['name',{name:'branch',operator:'startswith'}]
delay|300
`);
d('GridEditable',`mode|Dạng editor: inline, popup hoặc incell.
create|Cho phép thêm bản ghi.
update|Cho phép sửa.
destroy|Cho phép xóa.
confirmation|Bật hộp xác nhận xóa hoặc đặt lời nhắc.
editOn|Yêu cầu dblclick để mở editor incell.
`);
s('GridEditable',`mode|'popup'
create|true
update|true
destroy|false
confirmation|'Xóa bản ghi này?'
editOn|'dblclick'
`);
v('GridEditable',`mode|incell khi editable:true
confirmation|true
`);
d('GridScrollableOptions',`virtual|Bật windowing hàng local hoặc khai báo giao thức server range rõ ràng.
rowHeight|Chiều cao hàng cố định khi dùng virtual.
overscan|Số hàng vẽ bổ sung ngoài vùng thấy.
`);
s('GridScrollableOptions',`virtual|{rowHeight:36,overscan:6}
rowHeight|36
overscan|8
`);
d('FilterSuggestionOptions',`dataSource|Nguồn lookup độc lập, không lấy từ remote record API hoặc sửa Grid DataSource.
dataTextField|Tên trường chuỗi trong kết quả lookup.
suggestionOperator|Điều kiện lookup, độc lập với operator lọc thật.
minLength|Số ký tự tối thiểu để đề xuất.
delay|Delay tìm gợi ý, không phải debounce truy vấn dataset.
autoWidth|Điều chỉnh chiều rộng popup theo giá trị.
inputWidth|Chiều rộng input gợi ý.
ignoreCase|Bỏ qua phân biệt hoa thường.
maxSuggestions|Giới hạn gợi ý trả về (1–200).
requestTimeout|Thời hạn request lookup bằng ms; timeout không mở vô hạn request đang chờ.
maxTermLength|Giới hạn chiều dài từ khóa, tránh truy vấn quá lớn.
`);
v('FilterSuggestionOptions',`suggestionOperator|startswith
maxSuggestions|50
requestTimeout|10000 ms
maxTermLength|512
`);
s('FilterSuggestionOptions',`dataSource|['An','Bình','Chi']
dataTextField|'name'
suggestionOperator|'contains'
minLength|2
delay|250
autoWidth|true
inputWidth|160
ignoreCase|true
maxSuggestions|30
requestTimeout|8000
maxTermLength|128
`);
d('FilterCellOptions',`enabled|Bật/tắt riêng bộ lọc dòng.
operator|Toán tử áp dụng lên kết quả lọc thật.
showOperators|Hiện bộ chọn toán tử ở filter row.
autocomplete|Bật/tắt bộ gợi ý cho row; text thường vẫn lọc được.
dateFormat|Định dạng đầu vào ngày tháng.
debounce|Thời gian ms lọc live cho plain string/number (0–5000); false chỉ commit khi change/Enter.
template|Tạo bộ lọc custom trong element.
`);
s('FilterCellOptions',`enabled|false
operator|'contains'
showOperators|true
autocomplete|false
dateFormat|'dd/MM/yyyy'
debounce|350
template|({element}) => element.kendoDropDownList({dataSource:['Mới','Xong']})
`);
v('FilterCellOptions',`debounce|300 ms
`);
d('ColumnFilterOptions',`multi|Menu checklist các giá trị distinct; server mặc định chỉ có page hiện tại.
search|Cho tìm trong checklist.
checkAll|Hiển thị chọn tất cả giá trị của checklist.
dataSource|Nguồn distinct riêng khi cần danh sách server đầy đủ.
cell|Cấu hình filter row cho cột.
dateFormat|Format Core date ở filter, mặc định lấy format cột/culture.
autocomplete|Cấu hình gợi ý riêng menu hoặc tắt.
ignoreCase|Có bỏ qua chữ hoa thường không.
ui|Tạo filter control tùy chỉnh hoặc dùng autocomplete.
dataTextField|Tên trường hiển thị trong nguồn distinct riêng.
dataValueField|Tên trường giá trị trong nguồn distinct riêng.
`);
s('ColumnFilterOptions',`multi|true
search|true
checkAll|true
dataSource|[{name:'Mới'},{name:'Xong'}]
cell|{operator:'contains', debounce:400}
dateFormat|'dd/MM/yyyy'
autocomplete|{minLength:2,delay:250}
ignoreCase|true
ui|'autocomplete'
dataTextField|'name'
dataValueField|'id'
`);
d('GridOptions.sortable',`mode|single thay một cột; multiple cho nhiều cột; mixed linh hoạt theo thao tác phím.
allowUnsort|Cho bỏ trạng thái sort.
showIndexes|Hiện thứ tự trong sắp xếp nhiều cột.
`);
s('GridOptions.sortable',`mode|'multiple'
allowUnsort|true
showIndexes|true
`);
d('GridOptions.filterable',`mode|row cho lọc trực tiếp; menu cho lọc popup; 'menu, row' bật cả hai.
extra|Cho thêm điều kiện thứ hai AND/OR trong menu.
operators|Nhãn và tập toán tử theo kiểu trường.
messages|Nhãn riêng cho bộ lọc.
autocomplete|Tắt gợi ý toàn Grid hoặc cấu hình lookup.
ignoreCase|Mặc định so sánh chữ hoa thường cho bộ lọc chuỗi.
rowDebounce|Debounce lọc live của plain string/number (0–5000 ms). Enter flush ngay, blur không query trùng, IME đợi nhập xong. false trả về change/Enter.
`);
r('GridOptions.filterable',`rowDebounce|Bật mode:'row' hoặc 'menu, row'. Áp dụng input chuỗi/số thông thường, không thay đổi delay của lookup AutoComplete, date/boolean hay custom widget. Với cột có gợi ý, tắt autocomplete riêng nếu muốn lọc live thuần text.
`);
s('GridOptions.filterable',`mode|'menu'
extra|true
operators|{string:{contains:'Chứa',eq:'Bằng'}}
messages|{info:'Lọc dữ liệu'}
autocomplete|false
ignoreCase|true
rowDebounce|350
`);
v('GridOptions.filterable',`mode|menu
rowDebounce|300 ms
`);
d('GridCommand',`name|Tên lệnh tích hợp hoặc định danh riêng.
text|Nhãn lệnh, hoặc bộ nhãn edit/update/cancel.
click|Callback của lệnh custom; nhận sự kiện và sender.
visible|Điều kiện hiển thị nút với model hiện tại.
className|Lớp CSS của nút command.
iconClass|Lớp icon do app cung cấp, thay icon nguyên bản.
icon|Tên icon nguyên bản, hoặc false.
iconOnly|Chỉ vẽ icon (giữ nhãn accessible).
`);
s('GridCommand',`name|'edit'
text|'Sửa'
click|function(event) { console.log(event.sender); }
visible|model => !model.isNew()
className|'my-command'
iconClass|'my-icon'
icon|'edit'
iconOnly|true
`);
d('Grid',`
constructor|Tạo Grid trên host có sẵn; dùng runtime jQuery/Core từ install hoặc truyền runtime tương thích.
element|Host jQuery đã truyền vào Grid.
wrapper|Vùng DOM bao Grid, cùng host trong triển khai này.
table|Bảng HTML chứa header/body/footer.
thead|Phần header của bảng.
tbody|Phần hàng dữ liệu của bảng.
content|Vùng cuộn chứa bảng.
pager|Vùng phân trang.
toolbar|Vùng thanh lệnh.
options|Cấu hình hiện hành; dùng setOptions thay vì sửa trực tiếp.
dataSource|Core DataSource giữ query, model và dữ liệu.
columns|Các leaf columns nội bộ đã flatten; dùng phương thức hide/show/reorder hoặc getOptions/setOptions.
bind|Gắn listener; nhận event.sender và payload theo sự kiện.
one|Gắn listener chỉ chạy lần đầu.
unbind|Gỡ listener đã gắn hoặc mọi listener của tên event.
trigger|Phát event từ app, trả true khi event được preventDefault; không tự làm tác vụ tương ứng.
refresh|Vẽ lại Grid từ trạng thái đã tải; không phải read mới từ server.
dataItem|Tìm model tương ứng với một hàng đã render hoặc chỉ số hàng.
items|Trả về tập jQuery các hàng dữ liệu hiện được render.
select|Đọc tập ô/hàng đang chọn hoặc đặt lựa chọn bằng DOM.
clearSelection|Xóa lựa chọn hiện tại.
selectedKeyNames|Trả ID của lựa chọn đã giữ; cần schema.model.id cho khóa ổn định.
getSelectedData|Trả model đã sẵn có tương ứng với khóa chọn.
cellIndex|Chỉ số zero-based của cột hiển thị tương ứng ô.
scrollToItem|Cuộn tới model có ID được tải/sẵn có; không truy vấn tùy ý toàn server.
virtualState|Chẩn đoán cửa sổ remote: total, range, cache, generation, error; enabled:false ngoài remote.
virtualAggregates|Toàn bộ aggregates hợp lệ của query grouped remote; null trước tải, khi lỗi hoặc ngoài chế độ đó.
scrollToIndex|Nhảy tới chỉ số hàng zero-based; grouped tính cả slot header/footer; true chỉ xác nhận jump.
current|Đọc/đặt ô focus hiện tại.
collapseGroup|Thu gọn hàng nhóm đang render.
expandGroup|Mở rộng hàng nhóm đang render.
resizeColumn|Đặt chiều rộng cột px, tuân theo giới hạn; trả bool nếu chấp nhận.
autoFitColumn|Ước lượng chiều rộng từ tiêu đề và ô đã render.
autoFitColumns|Tự co nhiều cột theo dữ liệu đang hiển thị.
resizeRow|Đổi chiều cao một hàng thường.
resizeRows|Đổi chiều cao nhiều hàng theo tập DOM/chỉ số.
autoFitRow|Co một hàng theo nội dung thực tế.
autoFitRows|Co nhiều hàng theo nội dung đã render.
resetRowHeight|Bỏ chiều cao thủ công cho hàng đã chỉ định hoặc tất cả.
reorderColumn|Chuyển cột đến vị trí đích (index zero-based).
hideColumn|Ẩn một hoặc nhiều cột; Grid không ẩn cột cuối cùng.
showColumn|Hiện một hoặc nhiều cột.
lockColumn|Khóa cột về phía trái bằng sticky.
unlockColumn|Bỏ khóa cột đã khóa.
expandRow|Mở hàng chi tiết nếu có detailTemplate.
collapseRow|Đóng hàng chi tiết; hủy widget con.
editRow|Mở editor của hàng; mode/chính sách editable quyết định thao tác.
editCell|Mở editor trong một ô editable.
addRow|Mở form tạo bản ghi; bản nháp chưa được gửi trước Save.
saveRow|Kiểm tra hợp lệ và lưu editor; await boolean để biết thành công.
cancelRow|Hủy thay đổi editor; có thể từ chối qua cancel event.
closeCell|Đóng editor incell, cancel=true để bỏ thay đổi; có thể trả Promise khi lưu.
removeRow|Xóa hàng qua DataSource, xác nhận tùy cấu hình; await kết quả.
saveChanges|Đồng bộ các thay đổi chờ gửi; Promise<boolean> báo thành công.
cancelChanges|Hủy thay đổi chưa đồng bộ theo Core.
setDataSource|Đổi nguồn dữ liệu, có thể kèm gridState; không thay khi còn editor mở.
setOptions|Cập nhật cấu hình, dựng lại Grid cần thiết; không dùng khi editor đang mở.
getOptions|Snapshot cấu hình, page/filter/sort/group/aggregate, tìm kiếm và layout.
resize|Đo lại khu vực hiển thị sau khi container đổi kích thước.
saveAsExcel|Tạo và tải xuống XLSX của dữ liệu được chọn hoặc query theo excel options.
saveAsPDF|Tạo và tải PDF dữ liệu bảng.
saveAsCSV|Xuất CSV; Promise trả bytes hoặc null nếu bị hủy/thất bại.
destroy|Gỡ sự kiện, data bindings, editor/widget con và trả host về trạng thái ban đầu.
`);
s('Grid',`
constructor|const grid = new Grid('#orders', {dataSource: orders}, runtime);
bind|grid.bind('dataBound', e => console.log(e.sender.items().length));
one|grid.one('dataBound', () => console.log('Đã tải lần đầu'));
unbind|grid.unbind('dataBound');
trigger|grid.trigger('dataBound', {});
refresh|grid.refresh();
dataItem|const model = grid.dataItem(grid.items().first());
items|console.log(grid.items().length);
select|grid.select(grid.items().first());
clearSelection|grid.clearSelection();
selectedKeyNames|console.log(grid.selectedKeyNames());
getSelectedData|console.log(grid.getSelectedData().map(m => m.toJSON()));
cellIndex|const index = grid.cellIndex(grid.items().first().children('td').first());
scrollToItem|grid.scrollToItem(1);
virtualState|console.log(grid.virtualState());
virtualAggregates|console.log(grid.virtualAggregates());
scrollToIndex|grid.scrollToIndex(100);
current|grid.current(grid.items().first().children('td').first());
collapseGroup|grid.collapseGroup(groupHeader);
expandGroup|grid.expandGroup(groupHeader);
resizeColumn|grid.resizeColumn('name', 220);
autoFitColumn|grid.autoFitColumn('name');
autoFitColumns|grid.autoFitColumns(['name','amount']);
resizeRow|grid.resizeRow(grid.items().first(), 52);
resizeRows|grid.resizeRows(grid.items().slice(0, 3), 52);
autoFitRow|grid.autoFitRow(grid.items().first());
autoFitRows|grid.autoFitRows(grid.items());
resetRowHeight|grid.resetRowHeight();
reorderColumn|grid.reorderColumn(0, 'name');
hideColumn|grid.hideColumn('amount');
showColumn|grid.showColumn('amount');
lockColumn|grid.lockColumn('name');
unlockColumn|grid.unlockColumn('name');
expandRow|grid.expandRow(grid.items().first());
collapseRow|grid.collapseRow(grid.items().first());
editRow|grid.editRow(grid.items().first());
editCell|grid.editCell(grid.items().first().children('td').eq(1));
addRow|grid.addRow();
saveRow|const saved = await grid.saveRow();
cancelRow|grid.cancelRow();
closeCell|await grid.closeCell(false);
removeRow|const removed = await grid.removeRow(grid.items().first());
saveChanges|const saved = await grid.saveChanges();
cancelChanges|grid.cancelChanges();
setDataSource|grid.setDataSource({data:[{id:3,name:'Chi'}],pageSize:20});
setOptions|grid.setOptions({pageable:true,filterable:{mode:'menu'}});
getOptions|const settings = grid.getOptions();
resize|grid.resize();
saveAsExcel|await grid.saveAsExcel();
saveAsPDF|await grid.saveAsPDF();
saveAsCSV|const bytes = await grid.saveAsCSV();
destroy|grid.destroy();
`);
r('Grid',`
saveRow|Validate và commit; khi server từ chối editor/draft có thể vẫn mở. Không bảo đảm backend atomic.
getSelectedData|Không tải những row server chưa từng có trong cache.
autoFitColumn|Không đo toàn bộ database; chỉ lấy mẫu đã render. Cấu hình resizable.autoFitSampleRows.
autoFitColumns|Không đo toàn bộ server hoặc các hàng chưa render.
resizeRow|Không hỗ trợ hàng biến độ cao trong virtual scrolling.
resizeRows|Không hỗ trợ hàng biến độ cao trong virtual scrolling.
scrollToIndex|Chỉ dùng remote virtual. true không có nghĩa dữ liệu đã tới; xem virtualState hoặc dataBound.
getOptions|Callback không serializable. Đóng editor trước khi lấy snapshot; selection/active editor không lưu.
detailExpand|Cần detailTemplate.
destroy|Không hủy request write đã gửi tới backend.
saveAsExcel|Không cung cấp commercial Workbook hoặc OOXML workbook chỉnh sửa trong event.
saveAsPDF|Không render screenshot HTML.
`);
d('GridEvents',`
dataBinding|Trước khi dựng Grid; preventDefault chặn lần render.
dataBound|Sau khi dựng data rows; remote có thể phát nhiều lần và kèm virtual state.
changing|Trước lựa chọn do người dùng; preventDefault chặn thay đổi.
change|Sau thay đổi lựa chọn người dùng. Đọc sender.select() hoặc sender.selectedKeyNames().
sort|Trước thay đổi sort; preventDefault giữ sort cũ. Payload sort là descriptor đơn và sorts là toàn danh sách.
filter|Trước áp dụng filter cột; có field, filter (descriptor hoặc null).
group|Trước đổi grouping; e.groups chứa danh sách group descriptors.
page|Trước đổi page/pageSize; e.page, e.pageSize nếu đổi kích thước.
columnShow|Trước hiện cột; e.column.
columnHide|Trước ẩn cột; e.column.
columnLock|Trước khóa cột; e.column.
columnUnlock|Trước bỏ khóa; e.column.
columnResize|Trước áp dụng độ rộng; e.column, oldWidth, newWidth.
rowResize|Trước áp dụng chiều cao; e.row, rows, oldHeight, newHeight, oldHeights.
columnReorder|Trước đổi thứ tự cột; e.column, oldIndex, newIndex.
detailInit|Khi tạo nội dung hàng chi tiết; e.data là model, masterRow/detailRow/detailCell là jQuery.
detailExpand|Khi mở detail; e.masterRow và e.detailRow.
detailCollapse|Khi đóng detail; e.masterRow và e.detailRow.
groupExpand|Trước expand; group ID, grouped remote thêm path/count/aggregates.
groupCollapse|Trước collapse; group ID, grouped remote thêm path/count/aggregates.
beforeEdit|Trước editor mở; e.model.
edit|Khi editor đã tạo; e.model, container, row.
save|Trước ghi editor; e.model, container, values.
cancel|Trước hủy editor; e.model, container.
remove|Trước xóa; e.model, row.
saveChanges|Trước gọi DataSource.sync().
cellClose|Sau khi đóng editor incell; e.model, container, type 'save' hoặc 'cancel'.
excelExport|Trước tải XLSX; e.data, columns, workbook:null, không có Workbook thương mại.
pdfExport|Trước xuất PDF; e.data, columns.
csvExport|Trước xuất CSV; e.data, columns.
filterSuggestionError|Lookup gợi ý thất bại; e.field, scope (row/menu), error; user vẫn nhập trực tiếp.
error|Data operation/export/config không thành công; e.errorThrown hoặc chi tiết transport khi có.
`);
d('DataSourceOptions',`
data|Mảng dữ liệu local; Core chuyển phần tử thành model có observable fields.
transport|Khai báo read/create/update/destroy và chuyển đổi tham số HTTP.
schema|Cách lấy data, total, groups, aggregates, errors và schema model từ response.
page|Số trang ban đầu, từ 1.
pageSize|Số bản ghi trên một trang.
serverPaging|Giao paging cho server; schema.total cần tổng số record, không phải độ dài page.
serverFiltering|Gửi descriptor filter để backend thực hiện trên dataset đầy đủ.
serverSorting|Gửi sort để backend sắp xếp, không chỉ sắp xếp page hiện tại.
serverGrouping|Gửi group descriptors; backend trả cây groups theo Core schema.
serverAggregates|Gửi aggregate descriptors; backend trả global và nhóm theo toàn query.
sort|Sort descriptor hoặc mảng descriptor.
filter|Filter đơn, composite AND/OR hoặc mảng.
group|Một hoặc nhiều descriptor nhóm dữ liệu.
aggregate|Danh sách phép tổng hợp theo field.
batch|Gom các thao tác cùng loại khi sync thay vì từng yêu cầu riêng.
autoSync|Tự sync sau khi model đổi; Grid kiểm soát commit của editor để tránh nhiều write.
change|Khi DataSource thay đổi; action, items, field tùy thao tác.
error|Lỗi transport/schema; xhr, status hoặc errorThrown tùy lỗi.
requestStart|Trước request transport; e.type cho biết loại thao tác.
requestEnd|Sau request; e.type và response nếu có.
sync|Sau khi mọi transport sync thành công.
`);
s('DataSourceOptions',`data|[{id:1,name:'An',amount:200}]
transport|{read:{url:'/api/orders',dataType:'json'}}
schema|{data:'rows',total:'total',model:{id:'id'}}
page|1
pageSize|50
serverPaging|true
serverFiltering|true
serverSorting|true
serverGrouping|true
serverAggregates|true
sort|[{field:'amount',dir:'desc'}]
filter|{field:'name',operator:'contains',value:'An'}
group|[{field:'branch',dir:'asc'}]
aggregate|[{field:'amount',aggregate:'sum'}]
batch|true
autoSync|false
`);
v('DataSourceOptions',`data|[]
serverPaging|false
serverFiltering|false
serverSorting|false
serverGrouping|false
serverAggregates|false
batch|false
autoSync|false
`);
r('DataSourceOptions',`schema|Group/aggregate remote cần schema.groups, schema.aggregates và total đầy đủ. Dùng cả năm server flags để không tính toán một phần page.
serverPaging|Server phải tôn trọng skip/take và trả total trên toàn query đã lọc.
serverGrouping|Không phải native groupPaging của Grid thương mại. Dùng groupedRead nếu muốn logical-row virtual.
serverAggregates|Server chịu trách nhiệm tính số chính xác; client chỉ kiểm tra response hợp lệ.
batch|Không tự cung cấp transaction ở backend; viết xử lý atomic/idempotent nếu cần.
autoSync|Tác vụ ngoài Grid trên một shared DataSource do app tự đồng bộ.
`);
d('DataSourceOptions.schema',`data|Tên field chứa mảng bản ghi hoặc hàm trích dữ liệu.
total|Tên field/hàm lấy tổng record đã lọc.
groups|Tên field/hàm trích cây nhóm của server.
aggregates|Tên field/hàm lấy tổng hợp toàn query.
errors|Lấy lỗi nghiệp vụ trong response.
parse|Chuẩn hóa response trước các bước đọc khác.
model|Định danh và chỉ định kiểu/validation từng field.
`);
s('DataSourceOptions.schema',`data|'rows'
total|'total'
groups|'groups'
aggregates|'aggregates'
errors|'errors'
parse|response => response
model|{id:'id',fields:{amount:{type:'number'}}}
`);
d('DataSourceOptions.schema.model',`id|Tên field ID ổn định, duy nhất; dùng cho get, theo dõi model và chọn liên trang.
fields|Kiểu và quy tắc của từng trường dữ liệu.
`);
s('DataSourceOptions.schema.model',`id|'id'
fields|{id:{type:'number'},amount:{type:'number',validation:{min:0}}}
`);
d('Transport',`read|Đọc dữ liệu từ endpoint hoặc callback nhận request.data, success/error.
create|Đưa model mới tới backend.
update|Gửi thay đổi model tới backend.
destroy|Xóa model backend.
parameterMap|Chuyển descriptor transport thành query params/body. Không dùng cho custom callback transport.
`);
s('Transport',`read|{url:'/api/orders',type:'POST',contentType:'application/json'}
create|{url:'/api/orders/create',type:'POST'}
update|{url:'/api/orders/update',type:'POST'}
destroy|{url:'/api/orders/delete',type:'POST'}
parameterMap|(data,type) => type === 'read' ? JSON.stringify(data) : data
`);
d('ModelFields',`type|Kiểu dữ liệu để Core parse field và chọn editor tương ứng.
defaultValue|Giá trị mặc định của field trong model mới.
nullable|Cho phép null.
editable|Cho phép sửa field từ model/editor.
validation|Quy tắc kiểm tra, ví dụ required, min, max.
parse|Hàm chuyển giá trị đọc thành kiểu mong muốn.
from|Đường dẫn dữ liệu đầu vào nếu tên field API khác tên model.
`);
s('ModelFields',`type|'number'
defaultValue|0
nullable|true
editable|false
validation|{required:true,min:0}
parse|value => Number(value)
from|'totalAmount'
`);
d('DataSource',`
options|Cấu hình nguồn dữ liệu hiện tại.
data|Đọc mảng model đang có hoặc thay toàn bộ nguồn local.
view|Kết quả đang hiển thị sau sort/filter/group/paging, có thể là cây GroupResult.
at|Lấy model theo index trong data(), từ 0.
get|Tìm model theo ID schema.
getByUid|Tìm model theo UID nội bộ Core.
indexOf|Vị trí model trong data().
add|Thêm model mới vào DataSource.
insert|Chèn model vào index.
remove|Đánh dấu model bị xóa.
cancelChanges|Hủy thay đổi một hoặc mọi model chưa sync.
hasChanges|Có thay đổi chưa sync hay không; ID schema quan trọng để nhận biết bản ghi mới.
total|Tổng số record sau filter; remote cần total từ server.
totalPages|Số trang từ total/pageSize.
page|Đọc hoặc đổi trang (1-based).
pageSize|Đọc hoặc đổi số record/trang.
sort|Đọc hoặc đổi descriptor sắp xếp.
filter|Đọc hoặc đổi filter; null bỏ lọc.
group|Đọc hoặc đổi danh sách group descriptors.
aggregate|Đọc hoặc đổi descriptor tổng hợp.
aggregates|Kết quả tổng hợp theo field/phép tính.
query|Cập nhật query nhiều thay đổi cùng lúc và chạy xử lý hoặc đọc server.
read|Đọc lại transport/data, trả jQueryPromise.
fetch|Lấy data, chạy callback sau khi dữ liệu sẵn sàng.
sync|Gửi tạo/sửa/xóa chờ đến transport, trả jQueryPromise.
`);
s('DataSource',`
data|const models = ds.data();
view|console.log(ds.view());
at|const first = ds.at(0);
get|const model = ds.get(1);
getByUid|const model = ds.getByUid(ds.at(0).uid);
indexOf|console.log(ds.indexOf(ds.at(0)));
add|ds.add({name:'Đơn mới',amount:0});
insert|ds.insert(0,{name:'Đơn mới'});
remove|const model = ds.get(1); if(model) ds.remove(model);
cancelChanges|ds.cancelChanges();
hasChanges|console.log(ds.hasChanges());
total|console.log(ds.total());
totalPages|console.log(ds.totalPages());
page|ds.page(2);
pageSize|ds.pageSize(50);
sort|ds.sort({field:'amount',dir:'desc'});
filter|ds.filter({field:'name',operator:'contains',value:'An'});
group|ds.group({field:'branch',dir:'asc'});
aggregate|ds.aggregate([{field:'amount',aggregate:'sum'}]);
aggregates|console.log(ds.aggregates());
query|await ds.query({page:1,pageSize:25,sort:{field:'name',dir:'asc'}});
read|await ds.read();
fetch|await ds.fetch(function(){console.log(this.view());});
sync|if(ds.hasChanges()) await ds.sync();
`);
d('Observable',`bind|Gắn listener theo tên event.
one|Lắng nghe một lần rồi tự gỡ.
unbind|Gỡ listener cụ thể hoặc toàn bộ theo tên.
trigger|Phát event của Observable. Không tự thực hiện hành vi do tên event gợi ý.
`);
s('Observable',`bind|widget.bind('change', e => console.log(e.sender));
one|widget.one('change', e => console.log(e.sender));
unbind|widget.unbind('change');
trigger|widget.trigger('change', {});
`);
d('Model',`uid|Định danh nội bộ model, khác ID nghiệp vụ.
id|ID theo schema.model.id.
dirty|Model có sửa chưa đồng bộ.
dirtyFields|Các field đã bị thay đổi.
get|Đọc giá trị theo field.
set|Đặt giá trị observable, phát thay đổi cho DataSource.
isNew|Model được xem là mới hay đã có ID hợp lệ.
editable|Kiểm tra field cho phép chỉnh sửa theo schema.
toJSON|Trả dữ liệu thuần của model để dùng ngoài DataSource.
`);
s('Model',`get|model.get('name')
set|model.set('amount',100)
isNew|model.isNew()
editable|model.editable('amount')
toJSON|model.toJSON()
`);
d('AggregateDescriptor',`field|Trường cần tính tổng hợp.
aggregate|Phép tính sum, count, average, min hoặc max.
`);
s('AggregateDescriptor',`field|'amount'
aggregate|'sum'
`);
d('SortDescriptor',`field|Field sắp xếp.
dir|Hướng asc hoặc desc.
compare|So sánh custom cho sắp xếp local; hàm không gửi qua JSON server.
`);
s('SortDescriptor',`field|'name'
dir|'asc'
compare|(a,b) => String(a.name).localeCompare(String(b.name),'vi')
`);
d('GroupDescriptor',`aggregates|Danh sách phép tổng hợp riêng cho nhóm.
`);
s('GroupDescriptor',`aggregates|[{field:'amount',aggregate:'sum'}]
`);
d('FilterDescriptor',`field|Trường cần kiểm tra.
operator|Toán tử so sánh Core; hàm chỉ dùng cho xử lý local, không serialize qua JSON.
value|Giá trị đối chiếu; null/empty operators có thể không cần giá trị.
ignoreCase|Bỏ qua chữ hoa thường khi so sánh chuỗi.
`);
s('FilterDescriptor',`field|'name'
operator|'contains'
value|'An'
ignoreCase|true
`);
d('CompositeFilter',`logic|Ghép điều kiện bằng and/or.
filters|Danh sách điều kiện đơn và nhóm lồng nhau.
`);
s('CompositeFilter',`logic|'and'
filters|[{field:'amount',operator:'gte',value:100},{field:'name',operator:'contains',value:'An'}]
`);
d('DateOptionsBase',`
value|Ngày hoặc thời điểm ban đầu; Date hoặc chuỗi phù hợp format.
min|Ngày nhỏ nhất có thể chọn.
max|Ngày lớn nhất có thể chọn.
format|Định dạng hiển thị và nhập tay, theo Core date formatting.
parseFormats|Danh sách format bổ sung cho Core parse; strictInput mặc định chặn nhập không đúng format hiển thị.
culture|Culture Core của control, ví dụ vi-VN.
start|Góc nhìn lịch ban đầu (month/year/decade/century).
depth|Cấp độ chọn ngày cuối cùng.
dates|Danh sách ngày bổ sung cho calendar template.
disableDates|Vô hiệu hóa ngày theo mã ngày trong tuần hoặc callback.
animation|Cấu hình animation popup hoặc false.
dateInput|Dùng Core segmented date input thay plain text guard.
footer|Template footer lịch, false để ẩn.
strictInput|Kiểm tra nhập tay đúng format, lịch hợp lệ, min/max; áp dụng cho plain text bundled Core.
weekNumber|Hiện số tuần.
calendarButton|Tùy chọn nút lịch khai báo chung; không có chứng cứ nghiệm thu độc lập trên mọi biến thể Core.
componentType|Thiết kế lịch classic hoặc modern của Core.
size|Cỡ control.
rounded|Độ bo viền Core.
fillMode|Kiểu nền control Core.
month|Template ngày thuộc tháng hiện tại/ngoài tháng.
messages|Thông điệp bản địa hóa của lịch.
enable|Cho tương tác với control.
readonly|Không cho thay đổi giá trị.
`);
s('DateOptionsBase',`value|new Date(2026,11,27)
min|new Date(2026,0,1)
max|new Date(2027,11,31)
format|'dd/MM/yyyy'
parseFormats|['dd/MM/yyyy','yyyy-MM-dd']
culture|'vi-VN'
start|'year'
depth|'month'
dates|[new Date(2026,11,31)]
disableDates|date => !!date && date.getDay() === 0
animation|false
dateInput|false
footer|false
strictInput|true
weekNumber|true
calendarButton|true
componentType|'modern'
size|'small'
rounded|'medium'
fillMode|'outline'
month|{content:'#= data.value #'}
messages|{weekColumnHeader:'Tuần'}
enable|true
readonly|false
`);
v('DateOptionsBase',`value|null
culture|Culture Core đang dùng
format|Culture Core đang dùng
dateInput|false
strictInput|true cho bundled Core plain text; external Core không tự bật
weekNumber|false
start|month
depth|month
componentType|classic
size|medium
rounded|medium
fillMode|solid
parseFormats|[] trước khi Core chuẩn hóa
animation|{}
dates|[]
disableDates|null
`);
r('DateOptionsBase',`
strictInput|guard của Xóm UI không thay đổi value(Date) hoặc segmented dateInput. Chọn strictInput:false nếu cần Core chấp nhận nhiều parseFormats. Không bỏ validation ở server.
parseFormats|strictInput:false cho phép ứng dụng chọn các định dạng cũ; vẫn dùng validator backend.
month|Template string Core là code của app, khác template chuỗi giới hạn của Xóm Grid.
calendarButton|Được khai báo trong tập options tương thích. Chưa kiểm tra cụ thể, hãy dùng tài liệu Core hoặc kiểm thử phiên bản đang tích hợp.
`);
d('DateTimePickerOptions',`interval|Khoảng phút giữa các lựa chọn giờ.
timeFormat|Định dạng danh sách thời gian theo Core.
`);
s('DateTimePickerOptions',`interval|15
timeFormat|'HH:mm'
format|'dd/MM/yyyy HH:mm'
`);
v('DateTimePickerOptions',`interval|30 phút
timeFormat|Pattern giờ của culture
`);
v('DatePickerOptions',`min|1900-01-01
max|2099-12-31
`);
d('DatePicker',`value|Đọc hoặc đặt ngày (Date/null). Dùng Date để không phụ thuộc chuỗi.
min|Đọc hoặc đổi giới hạn ngày dưới.
max|Đọc hoặc đổi giới hạn ngày trên.
open|Mở calendar.
close|Đóng calendar.
setOptions|Cập nhật các option của control hiện có.
`);
s('DatePicker',`value|widget.value(new Date(2026,11,27));
min|widget.min(new Date(2026,0,1));
max|widget.max(new Date(2027,0,1));
open|widget.open();
close|widget.close();
setOptions|widget.setOptions({format:'dd/MM/yyyy'});
`);
d('DateTimePicker',`value|Đọc hoặc đặt thời điểm (ngày và giờ).
min|Đọc hoặc đặt thời điểm nhỏ nhất.
max|Đọc hoặc đặt thời điểm lớn nhất.
open|Mở popup date hoặc time.
close|Đóng popup date hoặc time.
toggle|Mở/đóng view theo trạng thái.
setOptions|Đổi cấu hình ngày/giờ của control hiện có.
`);
s('DateTimePicker',`value|widget.value(new Date(2026,11,27,14,30));
min|widget.min(new Date(2026,0,1,8,0));
max|widget.max(new Date(2027,0,1,18,0));
open|widget.open('time');
close|widget.close('time');
toggle|widget.toggle('date');
setOptions|widget.setOptions({format:'dd/MM/yyyy HH:mm',interval:15});
`);
d('Widget',`element|jQuery element ban đầu của control.
wrapper|jQuery vùng DOM được Core tạo ra.
options|Cấu hình control hiện tại.
enable|Bật hoặc tắt control.
readonly|Thay đổi chế độ chỉ đọc.
destroy|Hủy control Core và subscriptions của nó; quản lý host DOM ở ứng dụng.
`);
s('Widget',`enable|widget.enable(false);
readonly|widget.readonly(true);
destroy|widget.destroy();
`);
d('ListOptions',`
dataSource|Mảng hoặc Core DataSource/local/remote config của danh sách.
dataTextField|Field làm nhãn tìm kiếm/hiển thị.
dataValueField|Field làm giá trị lưu; AutoComplete chủ yếu dùng chuỗi nhãn.
autoBind|Đọc dữ liệu khi khởi tạo nếu loại control hỗ trợ.
valuePrimitive|Dùng giá trị primitive trong liên kết model của Core.
filter|Toán tử lọc danh sách none/startswith/endswith/contains.
ignoreCase|So sánh tìm kiếm không phân biệt chữ hoa chữ thường.
minLength|Độ dài từ khóa tối thiểu để truy vấn.
delay|Thời gian debounce tìm kiếm của Core, ms.
height|Chiều cao popup theo px.
autoWidth|Popup tự điều chỉnh độ rộng nếu phù hợp.
template|Template một mục danh sách.
headerTemplate|Template đầu danh sách.
footerTemplate|Template cuối danh sách.
noDataTemplate|Template Core khi danh sách không có dữ liệu; false để ẩn.
emptyState|Cấu hình card Xóm UI cho trạng thái trống (create* hoặc withPickerEmptyState).
groupTemplate|Template nhãn nhóm danh sách.
fixedGroupTemplate|Template header nhóm cố định khi cuộn.
virtual|Chế độ virtual của Core; khai báo itemHeight và adapter valueMapper nếu server yêu cầu.
popup|Cấu hình popup Core, ví dụ appendTo trong modal.
animation|Bật/tắt hoặc cấu hình animation.
messages|Chuỗi thông báo của loại control.
enabled|Bật/tắt tương tác.
readonly|Chỉ đọc.
size|Cỡ control.
rounded|Bo góc control.
fillMode|Kiểu nền control.
`);
s('ListOptions',`dataSource|[{id:1,name:'An'},{id:2,name:'Bình'}]
dataTextField|'name'
dataValueField|'id'
autoBind|true
valuePrimitive|true
filter|'contains'
ignoreCase|true
minLength|2
delay|300
height|220
autoWidth|true
template|'#: name #'
headerTemplate|'<strong>Khách hàng</strong>'
footerTemplate|'Danh sách'
noDataTemplate|'Không tìm thấy'
emptyState|{title:'Không có dữ liệu',icon:'search'}
groupTemplate|'#: data #'
fixedGroupTemplate|'#: data #'
virtual|{itemHeight:32,mapValueTo:'index'}
popup|{appendTo:document.querySelector('#form')}
animation|false
messages|{noData:'Không có dữ liệu'}
enabled|true
readonly|false
size|'small'
rounded|'medium'
fillMode|'outline'
`);
v('ListOptions',`ignoreCase|true
minLength|1
height|200
autoWidth|false
virtual|false
enabled|true
`);
v('DropDownListOptions',`filter|none
delay|500 ms
index|0
autoBind|true
`);
v('MultiSelectOptions',`delay|100 ms
clearButton|true
downArrow|false
`);
v('AutoCompleteOptions',`filter|startswith
delay|200 ms
suggest|false
highlightFirst|false
clearButton|true
`);
v('ComboBoxOptions',`filter|none
delay|200 ms
index|-1
suggest|false
highlightFirst|true
clearButton|true
autoBind|true
`);
r('ListOptions',`
emptyState|Direct jQuery kendo* plugin cần withPickerEmptyState(options); helper create* tự áp dụng. Đây là phần Xóm UI, không thuộc Core.
virtual|Đây là API virtual danh sách của Core, không phải remote virtual Grid. Adapter backend và value mapping thực tế phải test riêng.
template|Template Core nhận mã ứng dụng tin cậy; không truyền HTML chưa kiểm soát từ user.
delay|Giảm tần suất lookup của widget. Không thay thế rate-limit, xác thực hay giới hạn dữ liệu backend.
valuePrimitive|API tương thích Core: ý nghĩa tùy loại control và MVVM; không cam kết tất cả control dùng option này.
dataValueField|AutoComplete chọn text; không dùng như một selector ID bắt buộc.
`);
d('DropDownListOptions',`value|Giá trị chọn ban đầu.
text|Nhãn hiện tại khi cần hiển thị trước bind.
index|Vị trí lựa chọn ban đầu.
optionLabel|Mục nhắc chọn/giá trị rỗng.
optionLabelTemplate|Template mục optionLabel.
valueTemplate|Template phần giá trị đang chọn.
cascadeFrom|ID của control cha; danh sách con lọc theo cha.
cascadeFromField|Field con dùng để đối chiếu giá trị cha.
cascadeFromParentField|Field trên model cha được dùng làm giá trị cascade.
`);
s('DropDownListOptions',`value|1
text|'An'
index|0
optionLabel|'Chọn khách'
optionLabelTemplate|'<span>Chọn khách hàng</span>'
valueTemplate|'#: name #'
cascadeFrom|'region'
cascadeFromField|'regionId'
cascadeFromParentField|'id'
`);
d('MultiSelectOptions',`value|Mảng giá trị chọn ban đầu.
maxSelectedItems|Số lựa chọn tối đa.
placeholder|Nội dung khi chưa chọn.
autoClose|Đóng popup sau khi chọn mục.
tagMode|Hiện một tag tổng hợp hoặc nhiều tag.
tagTemplate|Template của tag được chọn.
clearButton|Nút xóa lựa chọn.
downArrow|Hiện mũi tên mở danh sách.
enforceMinLength|Không tự tìm danh sách nếu từ khóa dưới minLength.
`);
s('MultiSelectOptions',`value|[1,2]
maxSelectedItems|3
placeholder|'Chọn nhãn'
autoClose|false
tagMode|'multiple'
tagTemplate|'#: data.name #'
clearButton|true
downArrow|true
enforceMinLength|true
`);
d('AutoCompleteOptions',`value|Chuỗi gợi ý/nhập ban đầu.
placeholder|Nội dung gợi ý khi ô trống.
suggest|Tự gợi ý phần còn lại của chuỗi.
highlightFirst|Highlight đề xuất đầu tiên.
clearButton|Nút xóa chuỗi đã nhập.
enforceMinLength|Tôn trọng minLength khi lọc, không tự mở dữ liệu dưới giới hạn.
separator|Dấu phân cách khi chọn nhiều từ khóa trong ô text.
`);
s('AutoCompleteOptions',`value|'An'
placeholder|'Tìm tên'
suggest|true
highlightFirst|true
clearButton|true
enforceMinLength|true
separator|', '
`);
d('ComboBoxOptions',`value|Giá trị khởi tạo (có thể có custom text).
text|Nhãn hiển thị.
index|Vị trí chọn.
placeholder|Nội dung khi chưa nhập/chọn.
suggest|Gợi ý phần chữ còn thiếu.
clearButton|Nút xóa giá trị.
enforceMinLength|Tuân thủ minLength khi truy vấn.
highlightFirst|Highlight mục phù hợp đầu tiên.
cascadeFrom|ID của selector cha.
cascadeFromField|Field con để so sánh với cha.
cascadeFromParentField|Field trên model cha.
`);
s('ComboBoxOptions',`value|1
text|'An'
index|0
placeholder|'Tìm hoặc nhập'
suggest|true
clearButton|true
enforceMinLength|true
highlightFirst|true
cascadeFrom|'region'
cascadeFromField|'regionId'
cascadeFromParentField|'id'
`);
d('ListMethods',`
dataSource|Instance Core DataSource mà danh sách đang dùng.
input|Phần tử nhập liệu jQuery của control nếu có.
list|DOM jQuery của popup list.
ul|DOM jQuery của các mục danh sách.
value|Đọc hoặc đặt giá trị. Mảng với MultiSelect, chuỗi text với AutoComplete; không tự phát change khi đặt.
text|Đọc hoặc đặt nhãn hiện tại.
select|Đọc/đặt mục được chọn theo signature của control; không đồng nghĩa trigger event người dùng.
dataItem|Lấy model của mục hiện tại hoặc vị trí đã tải.
dataItems|Lấy danh sách model đang chọn.
search|Tìm theo từ khóa, qua filter của Core.
suggest|Gợi ý text ở input.
open|Mở popup.
close|Đóng popup.
toggle|Mở/đóng popup.
refresh|Vẽ lại danh sách từ data.
items|Các phần tử item danh sách đã render.
setDataSource|Thay bằng Core DataSource khác.
setOptions|Đổi cấu hình widget.
focus|Đưa focus về control.
`);
s('ListMethods',`value|widget.value(1);
text|widget.text('An');
select|widget.select(0);
dataItem|console.log(widget.dataItem());
dataItems|console.log(widget.dataItems());
search|widget.search('An');
suggest|widget.suggest('An');
open|widget.open();
close|widget.close();
toggle|widget.toggle(true);
refresh|widget.refresh();
items|console.log(widget.items());
setDataSource|widget.setDataSource(createDataSource({data:[{id:3,name:'Chi'}]}));
setOptions|widget.setOptions({filter:'contains',delay:300});
focus|widget.focus();
`);
s('MultiSelect',`value|widget.value([1,2]);`);
s('AutoComplete',`value|widget.value('An');
select|widget.select(widget.ul.children().first());`);
d('CoreEvents',`change|Khi giá trị thay đổi do tương tác; dùng e.sender.value() lấy kết quả. Đặt value bằng code thường không tự phát event.
open|Khi popup mở; DateTimePicker có view date/time trong payload khai báo.
close|Khi popup đóng; DateTimePicker có view date/time trong payload khai báo.
select|Khi chọn một item; e.item và e.dataItem trong list controls.
deselect|Khi bỏ tag đã chọn của MultiSelect; e.item, e.dataItem.
filtering|Khi control lọc danh sách; e.filter là descriptor.
dataBound|Sau khi bind/render dữ liệu danh sách.
cascade|Khi quan hệ cascading từ selector cha cập nhật giá trị con.
`);
d('GridRemoteVirtualOptions',`
remote|Bật server range virtualization read-only. Cần height, schema.model.id và server flags.
grouped|false hoặc bỏ qua để dùng flat range.
rowHeight|Chiều cao từng logical row, 24–100 px.
overscan|Số hàng render thêm, 0–50.
cachePages|Số trang cache giữ lại, 2–32.
maxConcurrent|Số range read đồng thời 1–4; source chính có thể read riêng.
maxRows|Giới hạn total và chiều cao wrapper 12 triệu px.
requestTimeout|Timeout request 1000–60000 ms.
pageSize|Fallback pageSize 20–500 khi Grid tạo DataSource.
offsetField|Tên response field echo skip đã yêu cầu.
takeField|Tên response field echo take đã yêu cầu.
totalField|Tên field tổng số dòng; mặc định schema.total.
snapshotField|Token phiên bản dữ liệu; khi thay đổi, hủy hiệu lực cửa sổ.
`);
s('GridRemoteVirtualOptions',`remote|true
grouped|false
rowHeight|36
overscan|8
cachePages|6
maxConcurrent|2
maxRows|100000
requestTimeout|12000
pageSize|50
offsetField|'skip'
takeField|'take'
totalField|'total'
snapshotField|'revision'
`);
d('GridLocalVirtualOptions',`remote|false hoặc bỏ qua: chỉ windowing dữ liệu đã có.
rowHeight|Chiều cao cố định mỗi data row.
overscan|Số hàng render thêm trước/sau viewport.
`);
s('GridLocalVirtualOptions',`remote|false
rowHeight|36
overscan|6
`);
d('GridGroupedRemoteVirtualOptions',`grouped|Bật grouped remote logical rows với groupedRead.
groupedRead|Endpoint riêng hoặc async callback (request, signal). Phải trả đúng fields và rows theo contract.
maxExpandedGroups|Tối đa số group paths được mở (1–1024).
`);
s('GridGroupedRemoteVirtualOptions',`grouped|true
groupedRead|'/api/report/grouped-window'
maxExpandedGroups|256
`);
d('GridGroupedRemoteRequest',`skip|Offset zero-based trong danh sách logical rows.
take|Số logical rows cần đọc.
page|Số trang logic từ 1.
pageSize|Kích thước trang logic.
sort|Danh sách sort.
filter|Filter đã kết hợp hoặc null.
group|Descriptor phân nhóm.
aggregate|Danh sách global aggregate cần tính.
expandedGroups|Danh sách path đang mở, xác định chính xác logical row order.
includeFooters|Có tính row footer nhóm vào output.
requestId|ID request phải echo chính xác trong response.
revision|Token revision phía server cần đối chiếu nếu có.
`);
d('GridGroupedRemoteResponse',`skip|Echo chính xác offset request.
take|Echo chính xác take request.
requestId|Echo request ID.
total|Tổng logical slots sau expand/collapse, gồm group header/footer và records.
recordTotal|Tổng record khớp filter, không phụ thuộc expandedGroups.
revision|Token dữ liệu/query ổn định để kiểm tra stale windows.
aggregates|Tổng hợp toàn filter, không chỉ các rows hiện tại.
rows|Mảng logical entries trong range: group, record hoặc footer.
`);
d('GridGroupedReadEndpoint',`url|Đường dẫn endpoint logical rows của groupedRead.
headers|HTTP headers tĩnh của app.
beforeSend|Core/jQuery hook trước request.
xhrFields|Thuộc tính XHR, ví dụ withCredentials nếu chính sách CORS cho phép.
`);
s('GridGroupedReadEndpoint',`url|'/api/report/grouped-window'
headers|{'X-Report':'orders'}
beforeSend|xhr => xhr.setRequestHeader('X-Report','orders')
xhrFields|{withCredentials:true}
`);
d('GridRemoteVirtualState',`enabled|true khi chế độ remote được bật; enabled:false là regular/local.
grouped|false hoặc không có với flat range.
active|Cấu hình và window manager đang hoạt động.
total|Tổng hàng đã xác minh hoặc null trước tải/lỗi.
pageSize|Kích thước trang range.
page|Trang logic hiện tại.
firstIndex|Chỉ số hàng đầu viewport từ 0.
start|Đầu range overscan (inclusive) hoặc null.
end|Cuối range (exclusive) hoặc null.
cachedPages|Số trang giữ cache.
cachedRows|Số hàng giữ cache.
inFlight|Số read đang chờ.
generation|Thế hệ query để loại stale response.
error|Thông báo lỗi hoặc null.
`);
d('GridGroupedRemoteVirtualState',`grouped|true nhận diện grouped remote.
recordTotal|Tổng record trong query, null nếu chưa xác minh.
expandedGroups|Số path nhóm đang mở.
cachedRecords|Số data records trong cache.
`);
d('GridState',`searchValue|Text toolbar search đã lưu.
baseFilter|Filter cơ bản không gồm search.
searchDescriptor|Filter descriptor riêng search.
virtualIndex|Row index remote để khôi phục vị trí.
virtualExpansion|Query key và paths mở; chỉ restore khi query khớp.
columnLayout|fixed giữ chiều rộng sau resize có chủ đích.
detailColumnWidth|Chiều rộng cột nút detail.
rowHeights|Danh sách chiều cao hàng theo stable ID.
`);
d('GridEmptyStateOptions',`template|Plain text hoặc callback trả Node cho thẻ zero-result; không interpret HTML string.
states|Cấu hình khác nhau cho từng empty kind.
`);
d('EmptyStatePresentation',`title|Tiêu đề trạng thái (text an toàn).
description|Mô tả hướng dẫn, false để ẩn.
icon|Chọn hình minh họa SVG built-in hoặc false.
locale|Ngôn ngữ fallback nhãn; vi hoặc en, có thể tùy chuỗi.
`);
s('EmptyStatePresentation',`title|'Chưa có đơn hàng'
description|'Thêm bản ghi để bắt đầu.'
icon|'box'
locale|'vi'
`);
d('EmptyStateOptions',`kind|Trạng thái empty/no-results/no-permission/error/loading/idle/unavailable.
action|Nút hành động có callback, chỉ chạy khi user bấm.
compact|Biến thể gọn.
announce|Cho thông báo ngữ nghĩa role status/alert; false khi host đã announce.
`);
s('EmptyStateOptions',`kind|'no-results'
action|{label:'Làm mới',onClick:({element})=>console.log(element)}
compact|true
announce|true
`);
d('EmptyStateAction',`label|Nhãn text của nút.
onClick|Callback nhận event, kind và element.
`);
s('EmptyStateAction',`label|'Tạo đơn'
onClick|({kind}) => console.log(kind)
`);
d('PickerEmptyStateOptions',`states|Override title/description/icon/locale theo từng kind; không gắn callback tương tác trong HTML template.
`);
s('PickerEmptyStateOptions',`states|{'no-results':{title:'Không tìm thấy',icon:'search'}}`);
s('GridEmptyStateOptions',`template|'Chưa có đơn hàng'
states|{error:{title:'Lỗi đọc',icon:'alert'}}
`);
d('ThemeOptions',`mode|light/dark/system: system theo giao diện thiết bị.
preset|Phong cách độc lập, mặc định xom.
tokens|Override token chung của mode hiện tại hoặc cả light/dark khi system.
light|Token riêng light, ưu tiên hơn tokens.
dark|Token riêng dark, ưu tiên hơn tokens.
`);
s('ThemeOptions',`mode|'system'
preset|'shadcn'
tokens|{accent:'#2563eb',radius:8}
light|{accent:'#166534'}
dark|{accent:'#93c5fd'}
`);
d('ThemeTokens',`accent|Màu thương hiệu cho nút/chọn.
surface|Mặt nền chính control và Grid.
surfaceAlt|Mặt nền thứ hai cho header/menu.
text|Màu chữ chính.
muted|Màu chữ phụ.
border|Màu viền.
danger|Màu lỗi/nguy hiểm.
warning|Màu cảnh báo.
success|Màu thành công.
info|Màu thông tin.
fontFamily|CSS font-family thường, không hàm CSS.
fontSize|Cỡ chữ 12–20px.
radius|Bán kính bo 0–24px.
density|compact/comfortable/spacious, điều chỉnh chiều cao và padding cân đối.
`);
s('ThemeTokens',`accent|'#2563eb'
surface|'#ffffff'
surfaceAlt|'#f4f6f8'
text|'#182534'
muted|'#445569'
border|'#cbd5e1'
danger|'#b91c1c'
warning|'#a16207'
success|'#166534'
info|'#1d4ed8'
fontFamily|'system-ui, sans-serif'
fontSize|14
radius|8
density|'compact'
`);
r('ThemeTokens',`accent|Màu phải #RGB/#RRGGBB đục. Validator từ chối cặp chữ/nền dưới 4.5:1 và palette không hợp lệ trước khi ghi DOM.
surface|Chỉ chọn palette có contrast hợp lệ; không phải mọi phối màu tùy ý đều được chấp nhận.
surfaceAlt|Cặp text/muted với cả hai mặt nền phải đủ tương phản.
text|Kiểm tra tương phản với hai nền.
muted|Kiểm tra tương phản với hai nền.
`);
d('ThemeState',`mode|Mode đã yêu cầu.
preset|Preset đã chọn.
resolvedMode|Mode thực sau khi áp dụng OS preference.
tokens|Token semantic hiệu lực; không phản ánh mọi custom CSS bên ngoài API.
`);
d('ThemePresetInfo',`id|ID preset dùng với setTheme().
name|Tên hiển thị.
description|Mô tả phong cách.
light|Preview token cho mode sáng.
dark|Preview token cho mode tối.
`);
d('ThemePresetPreview',`accent|Màu accent dạng preview.
surface|Nền chính.
surfaceAlt|Nền phụ.
radius|Radius preview.
density|Mật độ control.
fontSize|Cỡ chữ preview.
`);
d('XomIconOptions',`document|Document để tạo SVG, mặc định DOM hiện tại.
size|Chiều rộng/cao bằng px.
label|Nhãn cho hình có ý nghĩa riêng; mặc định icon trang trí aria-hidden.
className|Lớp CSS tùy chỉnh.
directional|Cho mirror icon ngang khi computed direction RTL.
`);
s('XomIconOptions',`document|document
size|20
label|'Tìm kiếm'
className|'action-icon'
directional|true
`);
d('InstallOptions',`culture|Đặt culture Core khi cài runtime.
theme|Bật theme document-level lúc cài.
coreIcons|Override icon của sáu control Core; không ghi đè plugin thương mại.
strictDateInput|Bật guard nhập ngày đúng format với plain input.
`);
s('InstallOptions',`culture|'vi-VN'
theme|{mode:'system',preset:'xom'}
coreIcons|true
strictDateInput|true
`);
v('InstallOptions',`coreIcons|true nếu bundled Core, false nếu external Core
strictDateInput|true nếu bundled Core, false nếu external Core
`);
d('Functions',`install|Khởi tạo module npm với jQuery tương thích sau DOM; Promise<Runtime>. Cho phép dùng lại global jQuery và Core đầy đủ; không trộn hai registry.
getRuntime|Lấy runtime sau install; throw nếu chưa khởi tạo.
setCulture|Đặt culture đã đăng ký (bao gồm vi-VN); throw nếu không tồn tại.
createGrid|Tạo Grid độc lập trên một host selector/DOM/jQuery; trả instance.
createDataSource|Tạo Core DataSource với config.
createDatePicker|Tạo DatePicker Core trên một input; trả instance.
createDateTimePicker|Tạo DateTimePicker Core trên một input; trả instance.
createDropDownList|Tạo DropDownList Core và tích hợp emptyState.
createMultiSelect|Tạo MultiSelect Core và tích hợp emptyState.
createAutoComplete|Tạo AutoComplete Core và tích hợp emptyState.
createComboBox|Tạo ComboBox Core và tích hợp emptyState.
createEmptyState|Tạo thẻ trạng thái HTMLDivElement an toàn; không tự mount.
renderEmptyState|Thay nội dung host bằng thẻ trạng thái, trả thẻ.
emptyStateTemplate|Trả callback template string an toàn cho widget; không hỗ trợ action tương tác ở HTML template.
withPickerEmptyState|Bổ sung noDataTemplate theo trạng thái DataSource; dùng cho plugin kendo* trực tiếp.
setTheme|Áp theme hợp lệ cho một browser document; không tự lưu qua reload.
getTheme|Lấy ThemeState hoặc null nếu chưa chọn (an toàn SSR).
resetTheme|Khôi phục khai báo theme document trước khi API chỉnh sửa.
getThemePresets|Liệt kê preset với preview light/dark, có thể gọi khi SSR.
createIcon|Tạo SVG nguyên bản từ tên icon có sẵn.
hasIcon|Kiểm tra tên icon có trong bộ icon.
iconNames|Mảng readonly các tên icon được hỗ trợ.
applyCoreIcons|Bật/tắt override SVG chọn lọc của sáu Core controls sau install.
version|Phiên bản library.
coreVersion|Phiên bản Core bundled.
`);
s('Functions',`install|import $ from 'jquery';\nimport {install} from '@hao159/xom-ui';\nimport '@hao159/xom-ui/style.css';\nconst runtime = await install($,{culture:'vi-VN'});
getRuntime|const runtime = getRuntime();\nconsole.log(runtime.coreVersion);
setCulture|setCulture('vi-VN');
createGrid|const grid = createGrid('#orders',{dataSource:orders,columns:['id','name']});
createDataSource|const ds = createDataSource({data:orders,schema:{model:{id:'id'}}});
createDatePicker|const widget = createDatePicker('#date',{format:'dd/MM/yyyy'});
createDateTimePicker|const widget = createDateTimePicker('#date',{format:'dd/MM/yyyy HH:mm'});
createDropDownList|const widget = createDropDownList('#picker',{dataSource:['Hà Nội','Huế'],filter:'contains'});
createMultiSelect|const widget = createMultiSelect('#picker',{dataSource:['Mới','Đã trả'],value:['Mới']});
createAutoComplete|const widget = createAutoComplete('#picker',{dataSource:['An','Bình'],filter:'contains',delay:250});
createComboBox|const widget = createComboBox('#picker',{dataSource:['Hà Nội','Huế'],filter:'contains'});
createEmptyState|const node = createEmptyState({kind:'loading',compact:true});\ndocument.body.append(node);
renderEmptyState|renderEmptyState('#orders-empty',{kind:'no-results',locale:'vi'});
emptyStateTemplate|const opts = {noDataTemplate:emptyStateTemplate({kind:'empty'})};\n$('#picker').kendoDropDownList(opts);
withPickerEmptyState|$('#picker').kendoDropDownList(withPickerEmptyState({dataSource:[]}));
setTheme|setTheme({mode:'system',preset:'shadcn',tokens:{radius:8}});
getTheme|console.log(getTheme());
resetTheme|resetTheme();
getThemePresets|console.table(getThemePresets().map(p=>({id:p.id,name:p.name})));
createIcon|document.querySelector('#icon').append(createIcon('calendar',{size:20,label:'Lịch'}));
hasIcon|if(hasIcon('search')) console.log('Icon hợp lệ');
iconNames|console.log(iconNames);
applyCoreIcons|applyCoreIcons(true);
version|console.log(version);
coreVersion|console.log(coreVersion);
`);
for(const type of ['GridExcelOptions','GridPdfOptions','GridCsvOptions']){
 d(type,`fileName|Tên file xuất.
allPages|Xuất toàn bộ query; remote đọc riêng theo giới hạn exportMaxRows, từ chối tập thiếu.
selectedOnly|Chỉ xuất hàng được chọn; remote cần stable ID và dataset đầy đủ/sẵn cache.
includeHidden|Cho xuất cả cột ẩn nếu exportable không chặn.
download|false trả kết quả thay vì mở tải file.
`);
 s(type,`fileName|'${type==='GridExcelOptions'?'orders.xlsx':type==='GridPdfOptions'?'orders.pdf':'orders.csv'}'
allPages|true
selectedOnly|true
includeHidden|true
download|false
`);
 v(type,`allPages|false
selectedOnly|false
includeHidden|false
download|true
`);
}
d('GridExcelOptions',`filterable|Tạo auto-filter trên worksheet.
sheetName|Tên worksheet.
freezeHeader|Cố định header khi cuộn.
title|Tiêu đề báo cáo.
alternatingRows|Đổi màu nền dòng xen kẽ.
rowHeight|Chiều cao hàng worksheet, pt.
dateMode|local giữ giờ hiển thị máy; utc dùng UTC.
currency|Mã tiền tệ cho format.
culture|Culture dùng để định dạng.
`);
s('GridExcelOptions',`filterable|true
sheetName|'Đơn hàng'
freezeHeader|true
title|'Báo cáo tháng'
alternatingRows|true
rowHeight|18
dateMode|'local'
currency|'VND'
culture|'vi-VN'
`);
v('GridExcelOptions',`fileName|Grid.xlsx
sheetName|Data
filterable|true
freezeHeader|true
alternatingRows|true
rowHeight|18 pt
dateMode|local
`);
d('GridPdfOptions',`paperSize|Khổ giấy.
landscape|In ngang.
title|Tiêu đề báo cáo.
repeatHeaders|Lặp header trên mỗi trang.
margin|Lề pt, chuỗi đơn vị hoặc object.
fontSize|Cỡ chữ pt, 6–18.
scale|Hệ số cỡ chữ/định dạng.
pageNumbers|Đánh số trang.
horizontalPageBreak|Chia nhiều trang ngang cho bảng rộng.
horizontalPageBreakRepeat|Lặp cột khóa trên trang ngang, field/index/danh sách hoặc false.
rowPageBreak|avoid ưu tiên không ngắt hàng.
formatter|Hàm định dạng dữ liệu PDF.
missingGlyphPolicy|replace dùng '?' khi font thiếu glyph; mặc định báo lỗi.
font|Font regular/bold có quyền nhúng với font bytes hoặc Base64.
`);
s('GridPdfOptions',`paperSize|'A4'
landscape|true
title|'Báo cáo'
repeatHeaders|true
margin|'12mm'
fontSize|10
scale|1
pageNumbers|true
horizontalPageBreak|true
horizontalPageBreakRepeat|'id'
rowPageBreak|'avoid'
formatter|(value, format, column, row) => String(value ?? '')
missingGlyphPolicy|'replace'
font|{regular:fontTTF,bold:fontBoldTTF}
`);
v('GridPdfOptions',`fileName|Grid.pdf
paperSize|a4
landscape|false
margin|28 pt
fontSize|9 pt
scale|1
repeatHeaders|true
pageNumbers|true
horizontalPageBreak|true
horizontalPageBreakRepeat|0
`);
d('GridCsvOptions',`delimiter|Ký tự phân cách cột trong CSV; giá trị được escape khi cần.`);
s('GridCsvOptions',`delimiter|';'`);
d('GridColumn',`exportValue|Hàm lấy dữ liệu xuất độc lập template hiển thị.
excelFormat|Mã định dạng số/ngày Excel, ưu tiên format.
excelWidth|Chiều rộng cột Excel tính theo ký tự.
pdfWidth|Chiều rộng cột PDF tính pt.
wrapText|Cho ô Excel xuống dòng.
excelAlign|Căn lề Excel.
pdfAlign|Căn lề PDF.
pdfValue|Hàm giá trị riêng của PDF.
`);
s('GridColumn',`exportValue|row=>row.get('amount')
excelFormat|'#,##0'
excelWidth|20
pdfWidth|100
wrapText|true
excelAlign|'right'
pdfAlign|'right'
pdfValue|row=>String(row.get('name'))
`);
const extra = {
 GridOptions:{filterMaxValues:'filterMaxValues?: number'},
 GridEditable:{editOn:"editOn?: 'dblclick'"},
 ColumnFilterOptions:{dataTextField:'dataTextField?: string',dataValueField:'dataValueField?: string'},
 GridColumn:{exportValue:'exportValue?: (row, column) => unknown',excelFormat:'excelFormat?: string',excelWidth:'excelWidth?: number',pdfWidth:'pdfWidth?: number',wrapText:'wrapText?: boolean',excelAlign:'excelAlign?: string',pdfAlign:'pdfAlign?: string',pdfValue:'pdfValue?: (row, column) => unknown'},
 GridExcelOptions:{download:'download?: boolean',alternatingRows:'alternatingRows?: boolean',rowHeight:'rowHeight?: number',dateMode:"dateMode?: 'local' | 'utc'",currency:'currency?: string',culture:'culture?: string'},
 GridPdfOptions:{download:'download?: boolean',fontSize:'fontSize?: number',scale:'scale?: number',pageNumbers:'pageNumbers?: boolean',horizontalPageBreak:'horizontalPageBreak?: boolean',horizontalPageBreakRepeat:'horizontalPageBreakRepeat?: string | number | (string | number)[] | false',rowPageBreak:"rowPageBreak?: 'avoid'",formatter:'formatter?: (value, format, column, row) => string',missingGlyphPolicy:"missingGlyphPolicy?: 'replace'",font:'font?: {regular: string | Uint8Array | ArrayBuffer; bold?: string | Uint8Array | ArrayBuffer}'},
};
const specs=[
 {id:'runtime',name:'Khởi tạo & Runtime',family:'Nền tảng',summary:'Install, factory, culture, constructor và entry points npm/classic. Xóm UI legacy 0.5.0 cần jQuery.',docs:['getting-started','core-integration','migration-vi'],funcs:['install','getRuntime','setCulture','version','coreVersion'],types:['InstallOptions','Runtime','KendoCore'],demo:'offline',init:'const runtime = await install($,{culture:"vi-VN"});'},
 {id:'grid',name:'Grid',family:'Dữ liệu',summary:'Grid do Xóm UI triển khai độc lập: paging, sorting, filtering, group, aggregate, CRUD, co giãn và virtual.',docs:['grid-coverage','server-record-grouping','remote-virtual-rows','grouped-server-virtual','grid-resizing','autocomplete','export','compatibility-matrix'],demo:'index',owner:'Grid',options:['GridOptions'],methods:['Grid'],types:['GridColumn','GridPageable','GridSearch','GridEditable','GridResizable','GridScrollableOptions','GridLocalVirtualOptions','GridRemoteVirtualOptions','GridGroupedRemoteVirtualOptions','GridGroupedReadEndpoint','GridGroupedRemoteRequest','GridGroupedRemoteResponse','GridRemoteVirtualState','GridGroupedRemoteVirtualState','GridState','GridCommand','GridEditorOptions','FilterSuggestionOptions','FilterCellOptions','ColumnFilterOptions','GridExcelOptions','GridPdfOptions','GridCsvOptions','GridEvent','GridGroupToggleEvent','GridEmptyStateOptions','GridGroupedRemoteEntry','GridVirtualState','GridGroupPath','GridGroupedAggregateWire','GridRowRef','GridEditMode','GridToolbar','ColumnRef','GridTemplate'],funcs:['createGrid'],init:"const grid = createGrid('#orders', {dataSource:orders, columns:['id','name','amount']});"},
 {id:'datasource',name:'DataSource',family:'Dữ liệu',summary:'DataSource và Model của Kendo UI Core mở. Hợp đồng record server với page/sort/filter/group/aggregate không phải commercial groupPaging.',owner:'Core',upstream:'data/datasource',options:['DataSourceOptions'],methods:['DataSource','Observable'],types:['Transport','TransportRequest','TransportAction','Model','ModelFields','AggregateDescriptor','SortDescriptor','GroupDescriptor','FilterDescriptor','CompositeFilter','GroupResult','AggregateResults','Filter','SortDirection','AggregateFunction','DataSourceInput'],funcs:['createDataSource'],docs:['server-record-grouping','remote-virtual-rows','grouped-server-virtual','core-integration'],demo:'index',init:"const ds = createDataSource({data:orders, pageSize:20, schema:{model:{id:'id'}}});"},
 ...['DatePicker','DateTimePicker','DropDownList','MultiSelect','AutoComplete','ComboBox'].map(name=>{
   const date=name.includes('Date'),options=[name+'Options',date?'DateOptionsBase':'ListOptions'];
   return {id:name.toLowerCase(),name,family:'Biểu mẫu',summary:date?(name==='DatePicker'?'Chọn ngày, nhập tay theo format và calendar Core.':'Chọn ngày giờ, quản lý format nhập tay và popup date/time.'):(name==='AutoComplete'?'Nhập text có gợi ý và debounce Core.':name==='ComboBox'?'Chọn giá trị hoặc nhập tự do có gợi ý.':name==='MultiSelect'?'Chọn nhiều giá trị và hiển thị tags.':'Chọn một giá trị từ danh sách và lọc tìm kiếm.'),owner:'Core',upstream:'ui/'+name.toLowerCase(),options,methods:[name,'Widget','Observable'],types:date?[]:['PickerEmptyStateOptions'],funcs:['create'+name],demo:date?'index':'autocomplete',docs:date?['core-integration','release-0.5.0']:['autocomplete','empty-state','core-integration'],init:`const widget = create${name}('#picker', ${date?`{format:'dd/MM/yyyy${name==='DateTimePicker'?' HH:mm':''}'}`:name==='AutoComplete'?"{dataSource:['An','Bình'],filter:'contains',delay:250}":"{dataSource:[{id:1,name:'An'},{id:2,name:'Bình'}],dataTextField:'name',dataValueField:'id',filter:'contains'}"});`};
 }),
 {id:'theme',name:'Theme & tokens',family:'Giao diện',summary:'Tám preset, light/dark/system, token ngữ nghĩa và tùy chỉnh document-level.',options:['ThemeOptions'],types:['ThemeTokens','ThemeState','ThemePresetInfo','ThemePresetPreview','ThemeInput','ThemeMode','ThemePreset','ThemeDensity'],funcs:['setTheme','getTheme','resetTheme','getThemePresets'],docs:['theme','theme-presets'],demo:'theme',init:"setTheme({mode:'system',preset:'xom'});"},
 {id:'icons',name:'SVG Icons',family:'Giao diện',summary:'Bộ 52 icon SVG nguyên bản, tên và kích thước có sẵn, hỗ trợ RTL chọn lọc.',options:['XomIconOptions'],types:['XomIconName'],funcs:['iconNames','hasIcon','createIcon','applyCoreIcons'],docs:['icons'],demo:'icons',init:"document.querySelector('#icon').append(createIcon('search',{size:20}));"},
 {id:'empty-state',name:'Empty states',family:'Giao diện',summary:'Bảy trạng thái rõ ý nghĩa, không suy diễn lỗi server thành không có dữ liệu.',options:['EmptyStateOptions','EmptyStatePresentation'],types:['EmptyStateAction','EmptyStateKind','EmptyStateIcon','GridEmptyStateOptions','GridEmptyStateTemplateContext','PickerEmptyStateOptions'],funcs:['createEmptyState','renderEmptyState','emptyStateTemplate','withPickerEmptyState'],docs:['empty-state'],demo:'empty-state',init:"renderEmptyState('#status',{kind:'empty',locale:'vi'});"}
];
const typeSummaries={
 GridColumn:'Cấu hình từng leaf column hoặc header nhóm. Các option thuộc columns[] của Grid.',
 GridRemoteVirtualOptions:'Read-only flat range: server nhận skip/take và echo metadata đúng; backend phải giữ sort/filter ổn định.',
 GridGroupedRemoteVirtualOptions:'Read-only logical-row paging; dùng groupedRead riêng, không phải native commercial groupPaging.',
 GridGroupedRemoteRequest:'Payload request logical rows tới groupedRead.',
 GridGroupedRemoteResponse:'Payload response phải echo request và trả đúng số slot; xem protocol để xây backend.',
 GridGroupedRemoteEntry:'Discriminated union: group/footer mang path/count/aggregates; record mang path/data.',
 GridEvent:'Event payload dùng chung, một số field chỉ có ở sự kiện thích hợp. Xem từng event để biết chi tiết thực tế.',
 GridGroupToggleEvent:'Payload mở hoặc thu nhóm; path/count/aggregates bổ sung ở grouped remote.',
 GridRemoteVirtualState:'State chẩn đoán đọc qua virtualState(), không thay trực tiếp.',
 GridGroupedRemoteVirtualState:'State chẩn đoán grouped remote; recordTotal khác total logical.',
 GridState:'Snapshot trạng thái do getOptions tạo, gắn lại qua gridState hoặc setOptions.',
 Model:'Observable model Core, được tạo từ schema và dùng trong DataSource.',
 GroupResult:'Cây group của Core, items có thể là group con hoặc models; aggregates ở từng nhóm.',
 AggregateResults:'Bản đồ theo field → tên phép aggregate → giá trị.',
 ThemeState:'Kết quả chỉ đọc từ getTheme/setTheme; không trực tiếp thay đổi DOM bằng sửa object.',
 EmptyStateKind:'Bảy trạng thái có ý nghĩa phân biệt. Chỉ empty/no-results là kết quả rỗng được xác nhận.',
 XomIconName:'Tên icon nguyên bản; kiểm tra bằng hasIcon hoặc xem demo gallery.',
};
const contextPath={
 GridPageable:'pageable',GridSearch:'search',GridEditable:'editable',GridResizable:'resizable',GridScrollableOptions:'scrollable',GridLocalVirtualOptions:'scrollable.virtual',GridRemoteVirtualOptions:'scrollable.virtual',GridGroupedRemoteVirtualOptions:'scrollable.virtual',GridGroupedReadEndpoint:'scrollable.virtual.groupedRead',GridState:'gridState',GridExcelOptions:'excel',GridPdfOptions:'pdf',GridCsvOptions:'csv',GridEmptyStateOptions:'noRecords',GridColumn:'columns[]',GridCommand:'columns[].command',GridEditorOptions:'columns[].editor(options)',FilterSuggestionOptions:'columns[].filterable.cell',FilterCellOptions:'columns[].filterable.cell',ColumnFilterOptions:'columns[].filterable',Transport:'transport',ModelFields:'schema.model.fields.<field>',TransportRequest:'transport callback request',AggregateDescriptor:'aggregate[]',SortDescriptor:'sort[]',GroupDescriptor:'group[]',FilterDescriptor:'filter',CompositeFilter:'filter',ThemeTokens:'tokens',ThemeOptions:'theme',EmptyStateOptions:'options',EmptyStatePresentation:'options',EmptyStateAction:'action',PickerEmptyStateOptions:'emptyState',XomIconOptions:'options'
};
function lookup(obj, scopes, key) {
 for(const sc of scopes)if(obj[sc+'.'+key]!==undefined)return obj[sc+'.'+key];
}
function inheritedScopes(scope){
 const inherit={GridGroupedRemoteVirtualOptions:['GridRemoteVirtualOptions'],GridGroupedRemoteVirtualState:['GridRemoteVirtualState'],FilterCellOptions:['FilterSuggestionOptions'],GroupDescriptor:['SortDescriptor'],GridEmptyStateOptions:['EmptyStateOptions','EmptyStatePresentation'],PickerEmptyStateOptions:['EmptyStatePresentation'],EmptyStateOptions:['EmptyStatePresentation']};
 return [scope,...(inherit[scope]||[])];
}
function optionForeign(scope){
 return ['GridGroupedRemoteRequest','GridGroupedRemoteResponse','GridRemoteVirtualState','GridGroupedRemoteVirtualState','GridEvent','GridGroupToggleEvent','GridEditorOptions','GridEmptyStateTemplateContext','ThemeState','ThemePresetInfo','ThemePresetPreview','TransportRequest','GroupResult','Runtime','KendoCore','Model'].includes(scope);
}
function literalSample(signature,name,scope){
 const text=signature.split(/:\s*/).slice(1).join(':');
 // Only literal alternatives, booleans and numbers; do not fabricate callbacks
 // or wire response contents for declarations without an authored example.
 const m=/^\s*('[^']+'|"[^"]+")/.exec(text);
 if(m)return m[1];
 if(/^\s*boolean\s*(?:$|\|)/.test(text))return 'true';
 if(/^\s*number\s*(?:$|\|)/.test(text))return '20';
 if(/^\s*string\s*;?$/.test(text))return "'Ví dụ'";
 return undefined;
}
function optionExample(c,scope,name,value){
 const path=contextPath[scope]|| (scope.startsWith(c.name+'Options.')?scope.split('.').slice(1).join('.'):'');
 if(scope.includes('.')&&!scope.startsWith('GridOptions.')&&!scope.startsWith('DataSourceOptions.')){
   const rest=scope.split('.').slice(1);
   const config=rest.reverse().reduce((val,seg)=>seg+':{'+val+'}',name+':'+value);
   return '// Một phần option '+scope+'; ghép vào cấu hình '+scope.split('.')[0]+'.\nconst config = {'+config+'};';
 }
 if(c.id==='grid'){
  let inner=path==='columns[]'? `columns:[{${name==='field'?'':"field:'name',"}${name}:${value}}]`:
   path==='columns[].filterable.cell'? `columns:[{field:'name',filterable:{cell:{${name}:${value}}}}],filterable:{mode:'row'}`:
   path==='columns[].filterable'? `columns:[{field:'name',filterable:{${name}:${value}}}],filterable:{mode:'menu'}`:
   path==='columns[].command'? `columns:[{command:[{${name==='name'?'':"name:'edit',"}${name}:${value}}]}]`:
   path?path.split('.').reverse().reduce((val,seg)=>`${seg}:{${val}}`,`${name}:${value}`):`${name}:${value}`;
  if(scope==='GridOptions.filterable'&&name==='rowDebounce')inner=`filterable:{mode:'row', autocomplete:false, rowDebounce:${value}}`;
  if(scope==='GridOptions.filterable'&&name==='extra')inner=`filterable:{mode:'menu',extra:${value}}`;
  if(scope==='GridOptions.sortable'&&name==='showIndexes')inner=`sortable:{mode:'multiple',showIndexes:${value}}`;
  if(scope==='GridOptions'&&name==='scrollable')inner='height:420,\n  '+inner;
  if(scope==='GridOptions'&&name==='persistSelection')return "createGrid('#orders', {\n  dataSource:{data:orders,schema:{model:{id:'id'}}},\n  selectable:'multiple,row', persistSelection:true\n});";
  if(path==='columns[].editor(options)')return null;
  if(scope.startsWith('GridRemoteVirtual')||scope.startsWith('GridGroupedRemote')||path.includes('groupedRead'))
   return `// Một phần cấu hình: thêm vào Grid remote theo hợp đồng server.\nconst config = {${inner}};`;
  return `createGrid('#orders', {\n  ${name==='dataSource'&&scope==='GridOptions'?'': 'dataSource:orders,\n  '}${inner}\n});`;
 }
 if(c.id==='datasource'){
  let p=path;
  if(scope.startsWith('DataSourceOptions.schema'))p=scope.split('.').slice(1).join('.');
  if(p.includes('[]')||p.includes('<field>')||p.includes('callback'))return `// Một descriptor hoặc một field schema\nconst option = { ${name}: ${value} };`;
  const inner=p?p.split('.').reverse().reduce((val,seg)=>`${seg}:{${val}}`,`${name}:${value}`):`${name}:${value}`;
  return `createDataSource({${inner}});`;
 }
 if(c.id==='runtime')return `await install($, {${name}:${value}});`;
 if(c.id==='theme')return `setTheme({${scope==='ThemeTokens'?`tokens:{${name}:${value}}`:`${name}:${value}`}});`;
 if(c.id==='icons')return `const icon = createIcon('search', {${name}:${value}});`;
 if(c.id==='empty-state')return `// Thêm vào options của createEmptyState / renderEmptyState\nconst config = {${name}:${value}};`;
 const init=c.init.split(', ').slice(1).join(', '); // explicit config context
 let baseOpts=c.id==='datepicker'?"format:'dd/MM/yyyy'":c.id==='datetimepicker'?"format:'dd/MM/yyyy HH:mm'":c.id==='autocomplete'?"dataSource:['An','Bình']":"dataSource:[{id:1,name:'An'},{id:2,name:'Bình'}],dataTextField:'name',dataValueField:'id'";
 if(name==='format'&&c.name.includes('Date'))baseOpts='';
 if(name==='dataSource')baseOpts='';
 if((name==='dataTextField'||name==='dataValueField'||name==='filter')&&baseOpts.includes(','+name+':'))baseOpts=baseOpts.replace(new RegExp(','+name+":'[^']*'"),'');
 return `create${c.name}('#picker', {\n  ${baseOpts?baseOpts+',\n  ':''}${name}:${value}\n});`;
}
function makeMember(c,source,m,category,key=m.name){
 const event=category==='events',isFn=category==='functions',isMethod=category==='methods',isProp=category==='properties';
 let scopes=[...inheritedScopes(source)];
 if(c.owner==='Core'&&c.id!=='datasource')scopes=[c.name+'Options'+(source.includes('.')?'.'+source.split('.').slice(1).join('.'):''),...scopes,event?'CoreEvents':'ListMethods'];
 if(c.id==='grid'&&event)scopes=['GridEvents',...scopes];
 if(isFn||source==='Functions')scopes=['Functions',...scopes];
 let desc=lookup(descriptions,scopes,m.name)||m.comment||typeSummaries[source]||`Thành viên ${m.name} của ${source}; xem kiểu khai báo và hướng dẫn tích hợp liên quan.`;
 let defaultValue=lookup(defaults,scopes,m.name);
 if(!defaultValue&&m.comment&&/default(?:s to)?\s+([^.;)]+)/i.test(m.comment))defaultValue=m.comment.match(/default(?:s to)?\s+([^.;)]+)/i)[1];
 let example=lookup(samples,scopes,m.name);
 if(event)example=`${c.id==='grid'?'grid':c.id==='datasource'?'ds':'widget'}.bind('${m.name}', function(e) {\n  console.log(e.sender, e);\n});`;
 else if(isMethod||isFn||isProp){if(!example&&isProp)example=`console.log(${c.id==='grid'?'grid':c.id==='datasource'?'ds':c.id==='theme'?'getTheme()':'widget'}.${m.name});`}
 else if(!optionForeign(source)){
   example=example??literalSample(m.signature,m.name,source);
   example=example!==undefined?optionExample(c,source,m.name,example):undefined;
 } else if(!example&&source.startsWith('GridGroupedRemote'))example=`// Xem contract request/response thực ở phần Server.\nconsole.log(request.${m.name});`;
 else if(!example&&source==='Runtime')example='console.log(getRuntime().'+m.name+');';
 else if(!example&&source==='KendoCore')example='console.log(getRuntime().kendo.'+m.name+');';
 else if(!example&&/State$/.test(source))example=`console.log(${c.id==='theme'?'getTheme()':'grid.virtualState()'}?.${m.name});`;
 else if(example&&source==='Model'){} // snippets use actual model instance
 let status=c.owner==='Core'?'Core upstream / Xóm UI declarations':'Xóm UI v0.5.0';
 if(m.runtimeOnly)status='Runtime / đã ghi trong guide; chưa khai báo riêng trong .d.ts';
 if(source==='DateOptionsBase'&&m.name==='calendarButton'||source==='ListOptions'&&['autoBind','valuePrimitive','dataValueField'].includes(m.name)&&c.id==='autocomplete')status='Khai báo tương thích; chưa kiểm chứng riêng trên control này';
 return {key,name:m.name,title:key,source,category,signature:m.signature,description:desc,defaultValue,example,remark:lookup(remarks,scopes,m.name),status,optional:m.optional};
}
export function legacyCatalog(indexText,themeText){
 const {declarations,functions}=parseDeclarations(indexText+'\n'+themeText);
 const result=[];
 for(const c of specs){
  const members=[],seen=new Map();
  function add(m,category,source,key=m.name){
   const id=category+'/'+key;
   if(seen.has(id)){const old=seen.get(id);if(!old.signature.includes(m.signature))old.signature+='\n'+m.signature;return}
   const entry=makeMember(c,source,m,category,key);members.push(entry);seen.set(id,entry);
   // Give object literals (sortable.mode, schema.model.fields, etc.) their own
   // pages; named configuration types are separate entries below.
   if(m.kind!=='methods'&&(category==='options'||category==='configuration')){
     const colon=m.signature.indexOf(':');const i=m.signature.indexOf('{',colon);
     if(i>=0&&colon>=0&&!m.signature.slice(colon,i).includes('=>')&&!m.signature.slice(colon,i).includes('(')&&!m.signature.slice(colon,i).includes('Record')){
       const j=matching(m.signature,i);if(j>i&&j-i<2500){
         for(const n of splitMembers(m.signature.slice(i+1,j)))if(n.kind==='options')add(n,category,source+'.'+m.name,key+'.'+n.name);
       }
     }
   }
  }
  function type(name,category,withMembers=true){
   const decl=declarations.get(name);if(!decl)throw new Error('Missing '+name);
   if(category==='configuration'){
    members.push({key:name,name,title:name,source:name,category:'types',signature:decl.signature,description:typeSummaries[name]||`Kiểu dữ liệu công khai ${name}; xem các member và hướng dẫn sử dụng liên quan.`,status:c.owner==='Core'?'Core declarations / hợp đồng tích hợp':'Xóm UI v0.5.0',optional:false});
   }
   if(!withMembers)return;
   const all=[...decl.members,...Object.entries(extra[name]||{}).map(([n,signature])=>({name:n,signature,kind:'options',optional:true,runtimeOnly:true,comment:''}))];
   for(const m of all){
    const cat=category==='configuration'?(m.kind==='methods'?'configuration':'configuration'):category==='methods'?(m.kind==='methods'?'methods':'properties'):m.kind==='events'?'events':'options';
    add(m,cat,name,category==='configuration'?name+'.'+m.name:m.name);
   }
  }
  for(const t of c.options||[])type(t,'options');
  for(const t of c.methods||[])type(t,'methods');
  for(const t of c.types||[])type(t,'configuration');
  for(const fn of c.funcs||[]){
   const item=functions.get(fn);if(!item)throw new Error('Missing '+fn);
   add(item,item.kind,'Functions');
  }
  const docs=c.docs||[];
  for(const m of members){
   m.url=`legacy/${c.id}/${m.category}/${m.key}.html`;
   m.component=c.id;m.componentName=c.name;
   if(m.category==='types')m.related=members.filter(n=>n.source===m.name&&n.category==='configuration').map(n=>n.url);
   if(!m.example&&m.category==='configuration'&&optionForeign(m.source)&&!m.signature.includes('('))m.description+=' Đây là dữ liệu nhận được, không phải option cần gán.';
  }
  result.push({...c,docs,members});
 }
 return {edition:'legacy',version:'0.5.0',label:'Legacy · v0.5.0',components:result};
}
// Additional nested/public result members. Keep these separate from general
// options because several are read-only state or callback context values.
d('Runtime',`version|Phiên bản Xóm UI trong runtime đã install.
coreVersion|Phiên bản Kendo Core thực tế đang dùng.
$|Registry jQuery dùng bởi runtime.
kendo|Core namespace chính thức.
Grid|Constructor Grid độc lập.
DataSource|Constructor Core DataSource.
DatePicker|Constructor Core DatePicker.
DateTimePicker|Constructor Core DateTimePicker.
DropDownList|Constructor Core DropDownList.
MultiSelect|Constructor Core MultiSelect.
AutoComplete|Constructor Core AutoComplete.
ComboBox|Constructor Core ComboBox.
createEmptyState|Factory tạo thẻ trạng thái DOM an toàn.
renderEmptyState|Mount thẻ trạng thái lên host.
emptyStateTemplate|Factory callback template text an toàn.
withPickerEmptyState|Bổ sung noDataTemplate vào các control list Core.
setTheme|Áp theme document.
getTheme|Lấy theme hiện tại.
resetTheme|Trả về theme trước đó.
getThemePresets|Liệt kê tám preset.
iconNames|Danh sách icon names.
hasIcon|Kiểm tra tên icon.
createIcon|Tạo SVG theo tên.
applyCoreIcons|Bật/tắt bộ icon thay thế Core.
`);
d('KendoCore',`version|Phiên bản Core đang hoạt động.
jQuery|jQuery subclass hoặc registry mà Core sử dụng.
data|Namespace dữ liệu chính thức của Core.
ui|Namespace constructor UI chính thức.
cultures|Các culture đã đăng ký.
culture|Đọc hoặc chọn culture đã đăng ký.
toString|Định dạng số/date theo format và culture.
parseDate|Parse chuỗi ngày hợp lệ, null nếu không đọc được.
parseFloat|Parse số theo culture; null nếu không hợp lệ.
htmlEncode|Encode text thành HTML an toàn để hiển thị.
destroy|Hủy Core widgets nằm trong host.
bind|Kết nối viewModel với DOM theo Core MVVM.
unbind|Gỡ bindings MVVM của DOM.
observable|Chuyển object thành model observable của Core.
`);
d('KendoCore.ui',`DatePicker|Constructor Core DatePicker.
DateTimePicker|Constructor Core DateTimePicker.
DropDownList|Constructor Core DropDownList.
MultiSelect|Constructor Core MultiSelect.
AutoComplete|Constructor Core AutoComplete.
ComboBox|Constructor Core ComboBox.
`);
d('KendoCore.data',`DataSource|Constructor Core DataSource.`);
d('GridColumn.editorOptions',`widget|Chọn date hoặc datetime editor của Grid.
format|Format hiển thị/nhập editor.
culture|Culture riêng của editor.
timeFormat|Format danh sách giờ ở DateTimePicker.
filter|Toán tử lọc của DropDownList cho columns.values.
`);
s('GridColumn.editorOptions',`widget|'datetime'
format|'dd/MM/yyyy HH:mm'
culture|'vi-VN'
timeFormat|'HH:mm'
filter|'contains'
`);
d('GridColumn.values',`text|Nhãn hiển thị của lựa chọn.
value|Giá trị, giữ đúng kiểu model.
`);
s('GridColumn.values',`text|'Mới'
value|1
`);
d('GridColumn.exportable',`excel|Có xuất cột vào XLSX không.
pdf|Có xuất cột vào PDF không.
`);
s('GridColumn.exportable',`excel|true
pdf|false
`);
d('GridSearch.fields',`name|Tên field mà toolbar search dò.
operator|Toán tử filter dùng cho field search.
`);
s('GridSearch.fields',`name|'name'
operator|'contains'
`);
d('GridState.virtualExpansion',`queryKey|Khóa query để bảo đảm paths lưu chỉ restore khi descriptor khớp.
paths|Danh sách path nhóm đã mở.
`);
d('GridState.rowHeights',`id|ID model ổn định.
height|Độ cao hàng đã chỉnh px.
`);
d('GridCommand.text',`edit|Nhãn nút sửa.
update|Nhãn nút lưu.
cancel|Nhãn nút hủy.
`);
s('GridCommand.text',`edit|'Sửa'
update|'Lưu'
cancel|'Hủy'
`);
d('GridEditorOptions',`field|Field đang chỉnh.
model|Model của hàng đang chỉnh.
format|Format của cột nếu có.
values|Danh sách lựa chọn của cột nếu có.
popupContainer|HTMLElement dialog khi popup edit, null với các mode khác.
`);
d('GridEditorOptions.values',`text|Nhãn lựa chọn.
value|Giá trị model.
`);
d('GridPdfOptions.margin',`top|Lề trên, số pt hoặc chuỗi đơn vị.
left|Lề trái, số pt hoặc chuỗi đơn vị.
right|Lề phải, số pt hoặc chuỗi đơn vị.
bottom|Lề dưới, số pt hoặc chuỗi đơn vị.
`);
s('GridPdfOptions.margin',`top|'12mm'
left|24
right|24
bottom|'10mm'
`);
d('GridPdfOptions.font',`regular|Dữ liệu font thường (có quyền nhúng).
bold|Dữ liệu font đậm (có quyền nhúng).
`);
d('GridVirtualState',`enabled|false nếu không phải remote; remote state có enabled:true.
`);
d('TransportRequest',`data|Tham số request được Core chuẩn bị.
success|Callback cung cấp response khi custom transport thành công.
error|Callback báo lỗi custom transport; cần gọi để không giữ request vô hạn.
`);
d('ModelFields.validation',`required|Không được để trống giá trị bắt buộc.
min|Giá trị nhỏ nhất hợp lệ.
max|Giá trị lớn nhất hợp lệ.
pattern|Pattern kiểm tra chuỗi.
`);
s('ModelFields.validation',`required|true
min|0
max|100
pattern|'[A-Z]+'
`);
d('DateOptionsBase.month',`content|Template ngày trong tháng.
empty|Template ngày trống/ngoài tháng.
`);
s('DateOptionsBase.month',`content|'#: data.value #'
empty|''
`);
d('ListOptions.virtual',`itemHeight|Chiều cao cố định một mục virtual theo px.
valueMapper|Callback ánh xạ value thành vị trí hoặc dataItem tùy mapValueTo; backend cần hỗ trợ nếu dùng server virtual.
mapValueTo|index hoặc dataItem, xác định loại kết quả ánh xạ.
`);
s('ListOptions.virtual',`itemHeight|32
mapValueTo|'index'
`);
d('GridEmptyStateTemplateContext',`sender|Grid phát sinh trạng thái trống.
kind|Loại trạng thái được xác minh.
`);
