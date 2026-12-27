(function(){
  const $=window.jQuery,k=window.kendo;
  const fail=e=>{const n=document.querySelector('#boot-error');n.hidden=false;n.textContent='Không mở được demo: '+(e?.message||e)};
  if(!$||!k||!$.fn.haoGrid){fail(new Error('Build assets chưa sẵn sàng. Chạy npm run build trước.'));return}
  const names=['Nguyễn Minh Anh','Phạm Thị Bảo Trâm','Trần Đức Huy','Lê Ngọc Mai','Đặng Gia Hân','Võ Quang Vinh','Huỳnh Tuấn Kiệt','Bùi Khánh Linh','Đỗ Hoàng Nam','Ngô Hồng Nhung'];
  const branches=['TP. Hồ Chí Minh','Hà Nội','Đà Nẵng','Cần Thơ'], statuses=['Mới','Đang xử lý','Hoàn thành','Đã hủy'];
  const orders=Array.from({length:1000},(_,i)=>({id:i+10001,customer:names[i%names.length]+' '+(Math.floor(i/10)+1),branch:branches[i%4],status:statuses[(i*7+Math.floor(i/4))%4],date:new Date(2026,11,1+i%26,8+i%10,i%60),amount:45000+((i*1379)%850)*1000,quantity:1+i%8,paid:i%3===0,notes:i%5===0?'Giao tận nơi':''}));
  const money=new Intl.NumberFormat('vi-VN');
  $('#metric-total').text(money.format(orders.reduce((a,o)=>a+o.amount,0)));
  const update=()=>$('#form-feedback').text('Đã chọn '+($('#branch').data('kendoDropDownList').value()||'mọi chi nhánh')+' · '+$('#statuses').data('kendoMultiSelect').value().length+' trạng thái');
  try{
   if(window.HaoUI?.setCulture)window.HaoUI.setCulture('vi-VN');
   $('#order-date').kendoDatePicker({format:'dd/MM/yyyy',parseFormats:['dd/MM/yyyy','yyyy-MM-dd'],min:new Date(2020,0,1),max:new Date(2035,11,31),change:update});
   $('#order-datetime').kendoDateTimePicker({format:'dd/MM/yyyy HH:mm',timeFormat:'HH:mm',interval:15,min:new Date(2020,0,1),max:new Date(2035,11,31),change:update});
   $('#branch').kendoDropDownList({dataSource:branches,optionLabel:'Tất cả chi nhánh',filter:'contains',change:update});
   $('#statuses').kendoMultiSelect({dataSource:statuses,placeholder:'Chọn trạng thái',filter:'contains',autoClose:false,change:update});
   let mode='local', grid;
   const model={id:'id',fields:{id:{type:'number',editable:false,nullable:true},customer:{type:'string',validation:{required:true}},branch:{type:'string',defaultValue:branches[0]},status:{type:'string',defaultValue:'Mới'},date:{type:'date',defaultValue:new Date()},amount:{type:'number',validation:{min:0}},quantity:{type:'number',validation:{min:1}},paid:{type:'boolean'},notes:{type:'string'}}};
   const editor=(container,options)=>$('<input required name="'+options.field+'" />').appendTo(container).kendoDropDownList({dataSource:options.field==='branch'?branches:statuses,value:options.model.get(options.field),change:function(){options.model.set(options.field,this.value())}});
   function init(remote){
    if(grid){grid.destroy();$('#orders').empty()}
    mode=remote?'remote':'local';
    let ds=remote?{transport:{read:{url:'/api/read',type:'POST',contentType:'application/json'},create:{url:'/api/create',type:'POST',contentType:'application/json'},update:{url:'/api/update',type:'POST',contentType:'application/json'},destroy:{url:'/api/destroy',type:'POST',contentType:'application/json'},parameterMap:o=>JSON.stringify(o)},schema:{data:r=>r.data??[r],total:r=>r.total??1,model},serverPaging:true,serverSorting:true,serverFiltering:true,pageSize:15,error:e=>$('#grid-feedback').text('Lỗi dữ liệu server: '+(e.xhr?.status||'request'))}:{data:orders.map(x=>({...x})),schema:{model},pageSize:15};
    const messages={empty:'Không có dữ liệu',loading:'Đang tải…',error:'Không tải được dữ liệu',retry:'Thử lại',cancel:'Hủy',apply:'Áp dụng',clear:'Xóa lọc',Filter:'Lọc',first:'Trang đầu',previous:'Trang trước',next:'Trang sau',last:'Trang cuối',page:'Trang',of:'/',items:'dòng',pageSize:'Số dòng mỗi trang',create:'Thêm đơn',excel:'Xuất Excel',pdf:'Xuất PDF',csv:'Xuất CSV',edit:'Sửa',destroy:'Xóa',update:'Lưu',confirmDelete:'Xóa đơn này?',groupHint:'Kéo tiêu đề cột vào đây để nhóm',ungroup:'Bỏ nhóm',columns:'Cột hiển thị',sortAsc:'Tăng dần',sortDesc:'Giảm dần',unsort:'Bỏ sắp xếp',group:'Nhóm theo',lock:'Cố định cột',unlock:'Bỏ cố định',moveLeft:'Dời trái',moveRight:'Dời phải',required:'Bắt buộc',invalid:'Giá trị không hợp lệ',expand:'Mở rộng',collapse:'Thu gọn',selectAll:'Chọn mọi dòng trang này',all:'Tất cả'};
    const columns=[{field:'id',title:'Mã đơn',width:105,locked:true},{field:'customer',title:'Khách hàng',width:200},{field:'branch',title:'Chi nhánh',width:160,editor},{field:'status',title:'Trạng thái',width:150,editor,filterable:{multi:true,search:true,values:statuses}},{field:'date',title:'Ngày đặt',width:135,format:'{0:dd/MM/yyyy}'},{field:'amount',title:'Thành tiền',width:145,format:'{0:n0}',aggregates:['sum']},{field:'quantity',title:'SL',width:85},{field:'paid',title:'Đã trả',width:100},{command:['edit','destroy'],title:'Thao tác',width:170,exportable:false}];
    $('#orders').haoGrid({dataSource:ds,columns,messages,height:window.innerWidth<850?520:470,sortable:{mode:'multiple'},filterable:true,pageable:{refresh:true,pageSizes:[10,15,30,50],buttonCount:5},groupable:!remote,resizable:true,reorderable:true,columnMenu:true,selectable:'multiple,row',persistSelection:true,editable:'inline',toolbar:['create','excel','pdf','csv'],excel:{fileName:'don-hang.xlsx'},pdf:{fileName:'don-hang.pdf'},csv:{fileName:'don-hang.csv'},dataBound:()=>$('#grid-feedback').text((remote?'Server mock':'Local')+' · Dữ liệu đã cập nhật')});
    grid=$('#orders').data('haoGrid');if(!grid)throw Error('Grid instance missing');
    $('#local-mode').attr('aria-pressed',String(!remote));$('#remote-mode').attr('aria-pressed',String(remote));
   }
   init(false);
   $('#local-mode').on('click',()=>{if(mode!=='local')init(false)});$('#remote-mode').on('click',()=>{if(mode!=='remote')init(true)});
   $('#apply-filters').on('click',()=>{const branch=$('#branch').data('kendoDropDownList').value(),selected=$('#statuses').data('kendoMultiSelect').value(),date=$('#order-date').data('kendoDatePicker').value();const filters=[];if(branch)filters.push({field:'branch',operator:'eq',value:branch});if(selected.length)filters.push({logic:'or',filters:selected.map(value=>({field:'status',operator:'eq',value}))});if(date){const start=new Date(date.getFullYear(),date.getMonth(),date.getDate()),end=new Date(start.getFullYear(),start.getMonth(),start.getDate()+1);filters.push({field:'date',operator:'gte',value:start},{field:'date',operator:'lt',value:end})}grid.dataSource.filter(filters.length?{logic:'and',filters}:null);update()});
   $('#reset-filters').on('click',()=>{$('#branch').data('kendoDropDownList').value('');$('#statuses').data('kendoMultiSelect').value([]);$('#order-date').data('kendoDatePicker').value(null);$('#order-datetime').data('kendoDateTimePicker').value(null);grid.dataSource.filter(null);update()});
   $('#copy-code').on('click',async()=>{try{await navigator.clipboard.writeText($('#sample-code').text());$('#copy-code').text('Đã sao chép')}catch{$('#copy-code').text('Chọn mã để sao chép')}});
   window.haoDemo={get grid(){return grid},orders,mode:()=>mode};
  }catch(e){fail(e)}
})();
