(() => {
  const H = window.HaoUI, $ = H.$;
  H.setCulture('vi-VN');
  const D = document;
  const theme = mode => {
    H.setTheme(mode==='custom'?{mode:'light',tokens:{accent:'#126c65',radius:9}}:mode);
    for(const button of D.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
  };
  const modeIcons={light:'sun',dark:'moon',custom:'settings'};
  for(const button of D.querySelectorAll('[data-mode]')){
    button.prepend(H.createIcon(modeIcons[button.dataset.mode],{size:16}));
    button.addEventListener('click',()=>theme(button.dataset.mode));
  }
  theme('light');
  const groups={
    'Điều hướng':['chevron-left','chevron-right','chevron-up','chevron-down','chevrons-up-down','first-page','last-page','arrow-left','arrow-right','arrow-up','arrow-down'],
    'Dữ liệu và bộ lọc':['sort-asc','sort-desc','sort-clear','search','filter','filter-clear','more-vertical','more-horizontal','columns','group','lock','unlock'],
    'Thao tác và lựa chọn':['plus','minus','check','x','x-circle','square','check-square','minus-square','edit','trash','save','refresh','undo','download','copy','external-link'],
    'Tài liệu, thời gian và trạng thái':['file-excel','file-pdf','file-csv','calendar','clock','alert-circle','info','warning','loader','sun','moon','monitor','settings']
  };
  for(const [title,icons] of Object.entries(groups)){
    const group=D.createElement('div'),h=D.createElement('h3'),cards=D.createElement('div');group.className='icon-group';h.textContent=title;cards.className='icon-cards';group.append(h,cards);
    for(const name of icons){
      const card=D.createElement('div'),label=D.createElement('code');card.className='icon-card';label.textContent=name;
      card.append(H.createIcon(name,{size:27}),label);cards.append(card);
    }
    D.querySelector('#icon-groups').append(group);
  }
  const staff=['An Nguyễn','Hạ Phạm','Minh Trần','Vy Lê','Tuấn Hồ','Linh Đỗ','Hoàng Vũ','Mai Bùi'];
  const branches=['Sài Gòn','Hà Nội','Đà Nẵng'];
  const states=['Hoàn thành','Đang giao','Chờ xử lý'];
  const rows=Array.from({length:36},(_,i)=>({id:6201+i,customer:staff[i%staff.length],branch:branches[Math.floor(i/3)%3],status:states[i%3],total:(i+7)*125000,date:new Date(2026,11,1+i%26)}));
  const model={id:'id',fields:{id:{type:'number',editable:false},customer:{type:'string'},branch:{type:'string'},status:{type:'string'},total:{type:'number'},date:{type:'date'}}};
  const g=H.createGrid('#icon-orders',{
    height:435,dataSource:{data:rows,schema:{model},pageSize:5,sort:{field:'total',dir:'desc'},aggregate:[{field:'total',aggregate:'sum'}]},
    toolbar:['create','excel','pdf','search'],editable:'inline',sortable:{mode:'multiple'},selectable:'multiple,row',groupable:true,filterable:true,columnMenu:true,resizable:{columns:true,rows:true},pageable:{pageSizes:[5,10,20],refresh:true},
    messages:{create:'Thêm đơn',excel:'Excel',pdf:'PDF',search:'Tìm đơn hàng…',groupHint:'Kéo tiêu đề cột vào đây để nhóm',edit:'Sửa',destroy:'Xóa',first:'Trang đầu',last:'Trang cuối',previous:'Trang trước',next:'Trang sau',items:'đơn',of:'/',pageSize:'Hiển thị',selectAll:'Chọn mọi đơn trên trang này',Filter:'Lọc',apply:'Áp dụng',clear:'Xóa lọc',columns:'Cột',group:'Nhóm theo',lock:'Ghim cột',unlock:'Bỏ ghim',sortAsc:'Sắp xếp tăng',sortDesc:'Sắp xếp giảm',unsort:'Bỏ sắp xếp',and:'Và',or:'Hoặc',cancel:'Hủy',update:'Lưu'},
    columns:[{selectable:true,width:43},{field:'id',title:'Mã đơn',width:103},{field:'customer',title:'Khách hàng',width:171},{field:'branch',title:'Chi nhánh',width:137},{field:'status',title:'Trạng thái',width:136,template:m=>{
      const span=D.createElement('span');span.style.display='inline-flex';span.style.alignItems='center';span.style.gap='5px';span.style.color=m.status==='Hoàn thành'?'var(--hao-ui-success,#16815c)':m.status==='Đang giao'?'var(--hao-ui-accent,#245cc9)':'var(--hao-ui-muted,#627185)';
      span.append(H.createIcon(m.status==='Hoàn thành'?'check':m.status==='Đang giao'?'clock':'info',{size:15}),D.createTextNode(m.status));return span;
    }},{field:'total',title:'Tổng tiền',format:'{0:n0}',width:145,footerTemplate:d=>'Tổng: '+H.kendo.toString(d.sum,'n0')},{command:[{name:'edit',text:'Sửa'},{name:'destroy',text:'Xóa',icon:'trash',iconOnly:true}],title:'Thao tác',width:146}]
  });
  H.createDatePicker('#icon-date',{value:new Date(2026,11,27),format:'dd/MM/yyyy'});
  H.createDateTimePicker('#icon-datetime',{value:new Date(2026,11,27,9,30),format:'dd/MM/yyyy HH:mm'});
  H.createDropDownList('#icon-branch',{dataSource:branches,filter:'contains',value:'Sài Gòn'});
  H.createMultiSelect('#icon-multi',{dataSource:['Bán lẻ','Đối tác','VIP'],value:['Bán lẻ','VIP']});
  H.createAutoComplete('#icon-auto',{dataSource:staff,value:'An Nguyễn',filter:'contains'});
  H.createComboBox('#icon-combo',{dataSource:states,filter:'contains',value:'Hoàn thành'});
  window.iconGrid=g;
})();
