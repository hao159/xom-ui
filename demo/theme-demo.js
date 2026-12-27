(function(){
 const H=window.HaoUI,$=window.jQuery,status=document.getElementById('theme-status'),error=document.getElementById('theme-error');
 if(!H?.setTheme||!H?.getThemePresets||!$){status.textContent='Chạy npm run build để mở demo.';return}
 H.setCulture('vi-VN');
 const branches=['TP. Hồ Chí Minh','Hà Nội','Đà Nẵng','Cần Thơ'],statuses=['Mới','Đang xử lý','Hoàn thành','Đã hủy'];
 const names=['Nguyễn Minh Anh','Phạm Bảo Trâm','Trần Đức Huy','Lê Ngọc Mai','Đặng Gia Hân','Võ Quang Vinh','Huỳnh Tuấn Kiệt','Bùi Khánh Linh'];
 const rows=Array.from({length:48},(_,i)=>({id:10001+i,name:names[i%names.length],branch:branches[i%4],status:statuses[(i+Math.floor(i/4))%4],date:new Date(2026,11,1+i%27,8+i%10,i%60),amount:75000+i*18500,paid:i%3===0}));
 const money=new Intl.NumberFormat('vi-VN');
 $('#order-count').text(rows.length);$('#paid-count').text(rows.filter(r=>r.paid).length);$('#order-total').text(money.format(rows.reduce((sum,r)=>sum+r.amount,0)));
 const fonts={system:undefined,arial:'Arial, Helvetica, sans-serif',mono:'Consolas, Monaco, monospace',serif:'Georgia, Times New Roman, serif'};
 const presets=H.getThemePresets();
 const shortNames={hao:'Hảo Classic',shadcn:'Shadcn',heroui:'HeroUI',material:'Material',antd:'Ant Design',fluent:'Fluent',bootstrap:'Bootstrap',daisyui:'daisyUI'};
 let mode='light',preset='hao',overrides={};
 for(const info of presets){
  const button=document.createElement('button');button.type='button';button.className='preset-button';button.dataset.preset=info.id;button.title=info.name+' · '+info.description;button.setAttribute('aria-label',info.name);
  const preview=document.createElement('span');preview.className='preset-sample';preview.setAttribute('aria-hidden','true');
  const label=document.createElement('span');label.textContent=shortNames[info.id];button.append(preview,label);
  button.addEventListener('click',()=>{preset=info.id;overrides={};$('#font-family').val('system');renderTheme()});
  document.getElementById('preset-list').append(button);
 }
 function renderTheme(){
  try{
   const cfg={mode,preset,tokens:{...overrides}},state=H.setTheme(cfg),current=state.tokens;
   for(const entry of presets){
    const p=entry[state.resolvedMode],button=document.querySelector('[data-preset="'+entry.id+'"]'),sample=button.querySelector('.preset-sample');
    button.setAttribute('aria-pressed',String(entry.id===preset));sample.style.setProperty('--sample-surface',p.surface);sample.style.setProperty('--sample-accent',p.accent);sample.style.setProperty('--sample-radius',Math.min(7,p.radius/2)+'px');
   }
   $('#preset-info').text(presets.find(p=>p.id===preset).description);
   document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
   document.querySelectorAll('[data-density]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.density===current.density)));
   document.querySelectorAll('[data-accent]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.accent===current.accent)));
   $('#radius').val(current.radius);$('#font-size').val(current.fontSize);$('#radius-value').text(current.radius+'px');$('#font-size-value').text(current.fontSize+'px');$('#custom-color').val(current.accent);
   status.textContent='● '+({light:'Sáng',dark:'Tối',system:'Hệ thống · '+(state.resolvedMode==='dark'?'Tối':'Sáng')}[mode]);
   $('#theme-code').text('HaoUI.setTheme('+JSON.stringify(cfg,null,2)+');');error.hidden=true;
  }catch(e){error.textContent=e.message;error.hidden=false}
 }
 document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.mode;renderTheme()}));
 document.querySelectorAll('[data-accent]').forEach(b=>b.addEventListener('click',()=>{overrides.accent=b.dataset.accent;renderTheme()}));
 document.querySelectorAll('[data-density]').forEach(b=>b.addEventListener('click',()=>{overrides.density=b.dataset.density;renderTheme()}));
 $('#custom-color').on('input',()=>{overrides.accent=$('#custom-color').val();renderTheme()});
 $('#radius').on('input',()=>{overrides.radius=Number($('#radius').val());renderTheme()});
 $('#font-size').on('input',()=>{overrides.fontSize=Number($('#font-size').val());renderTheme()});
 $('#font-family').on('change',()=>{const family=fonts[$('#font-family').val()];if(family)overrides.fontFamily=family;else delete overrides.fontFamily;renderTheme()});
 $('#reset-style').on('click',()=>{overrides={};$('#font-family').val('system');renderTheme()});
 window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change',()=>{if(mode==='system')renderTheme()});
 renderTheme();
 try{
  const dateOpts={format:'dd/MM/yyyy',animation:false,min:new Date(2020,0,1),max:new Date(2035,11,31)};
  $('#theme-date').kendoDatePicker({...dateOpts,value:new Date(2026,11,14)});
  $('#theme-datetime').kendoDateTimePicker({...dateOpts,format:'dd/MM/yyyy HH:mm',timeFormat:'HH:mm',interval:30,value:new Date(2026,11,27,14,0)});
  $('#theme-branch').kendoDropDownList({dataSource:branches,optionLabel:'Tất cả chi nhánh',filter:'contains',animation:false});
  $('#theme-status-select').kendoMultiSelect({dataSource:statuses,value:['Mới','Hoàn thành'],filter:'contains',autoClose:false,animation:false});
  $('#theme-auto').kendoAutoComplete({dataSource:names,filter:'contains',placeholder:'Tìm tên khách hàng',animation:false,minLength:1,delay:0});
  $('#theme-combo').kendoComboBox({dataSource:['Cửa hàng','Website','Ứng dụng','Sàn TMĐT'],value:'Website',filter:'contains',suggest:true,animation:false});
  $('#theme-disabled').kendoDatePicker({...dateOpts,value:new Date(2026,11,1),enable:false});
  $('#theme-readonly').kendoDropDownList({dataSource:branches,value:branches[0]}).data('kendoDropDownList').readonly(true);
  $('#theme-invalid').kendoDatePicker({...dateOpts}).data('kendoDatePicker').wrapper.addClass('k-invalid');$('#theme-invalid').attr('aria-invalid','true').val('32/12/2026');
  const options={dataSource:{data:rows,schema:{model:{id:'id',fields:{id:{type:'number',editable:false},name:{type:'string',validation:{required:true}},branch:{type:'string'},status:{type:'string'},date:{type:'date'},amount:{type:'number'},paid:{type:'boolean'}}}},pageSize:12,aggregate:[{field:'amount',aggregate:'sum'}]},
   columns:[{field:'id',title:'Mã',width:95,locked:true},{field:'name',title:'Khách hàng',width:180},{field:'branch',title:'Chi nhánh',width:155,editor:(container,o)=>$('<input required>').attr('name',o.field).appendTo(container).kendoDropDownList({dataSource:branches,value:o.model.get(o.field),change:function(){o.model.set(o.field,this.value())}})},{field:'status',title:'Trạng thái',width:135,filterable:{multi:true,search:true,values:statuses}},{field:'date',title:'Ngày đặt',width:130,format:'{0:dd/MM/yyyy}'},{field:'amount',title:'Thành tiền',width:145,format:'{0:n0}',aggregates:['sum'],footerTemplate:d=>'Tổng: '+money.format(d?.sum??0),groupFooterTemplate:d=>money.format(d?.sum??0)},{command:['edit','destroy'],title:'Thao tác',width:140}],
   height:window.innerWidth<720?440:385,sortable:{mode:'multiple'},pageable:{pageSizes:[12,24,48],buttonCount:4},filterable:true,groupable:true,columnMenu:true,resizable:true,reorderable:true,selectable:'multiple,row',editable:'popup',toolbar:['create','excel','csv'],excel:{fileName:'theme-demo.xlsx'},csv:{fileName:'theme-demo.csv'},
   messages:{create:'Thêm đơn',excel:'Xuất Excel',csv:'Xuất CSV',edit:'Sửa',destroy:'Xóa',update:'Lưu',cancel:'Hủy',groupHint:'Kéo tiêu đề cột vào đây để nhóm',required:'Bắt buộc',apply:'Áp dụng',clear:'Xóa lọc',empty:'Không có dữ liệu',items:'dòng',pageSize:'Số dòng mỗi trang',confirmDelete:'Xóa đơn này?'},
   dataBound:function(){ $('#grid-state').text('Đã tải '+this.dataSource.total()+' đơn · Mở menu cột hoặc chọn một dòng để xem trạng thái tương tác.') }};
  $('#theme-orders').haoGrid(options);const grid=$('#theme-orders').data('haoGrid');
  $('#filter-apply').on('click',()=>{const clauses=[],branch=$('#theme-branch').data('kendoDropDownList').value(),selected=$('#theme-status-select').data('kendoMultiSelect').value(),date=$('#theme-date').data('kendoDatePicker').value(),name=$('#theme-auto').data('kendoAutoComplete').value().trim();if(name)clauses.push({field:'name',operator:'contains',value:name});if(branch)clauses.push({field:'branch',operator:'eq',value:branch});if(selected.length)clauses.push({logic:'or',filters:selected.map(value=>({field:'status',operator:'eq',value}))});if(date)clauses.push({field:'date',operator:'gte',value:new Date(date.getFullYear(),date.getMonth(),date.getDate())},{field:'date',operator:'lt',value:new Date(date.getFullYear(),date.getMonth(),date.getDate()+1)});grid.dataSource.filter(clauses.length?{logic:'and',filters:clauses}:null);$('#filter-status').text('Đã áp dụng bộ lọc · '+grid.dataSource.total()+' đơn')});
  $('#filter-reset').on('click',()=>{$('#theme-auto').data('kendoAutoComplete').value('');$('#theme-combo').data('kendoComboBox').value('');$('#theme-date').data('kendoDatePicker').value(null);$('#theme-branch').data('kendoDropDownList').value('');$('#theme-status-select').data('kendoMultiSelect').value([]);grid.dataSource.filter(null);$('#filter-status').text('Đã xóa bộ lọc')});
  window.haoThemeDemo={grid,rows,theme:()=>H.getTheme()};
 }catch(e){status.textContent='Lỗi mở demo';error.textContent=e.message;error.hidden=false;throw e}
})();
