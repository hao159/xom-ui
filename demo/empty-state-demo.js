(async()=>{
  const h=window.HaoUI;
  await h.ready;
  h.setCulture('vi-VN');
  h.setTheme({mode:'light',tokens:{accent:'#126c65',radius:8,density:'comfortable'}});
  const kinds=['empty','no-results','no-permission','error','loading','idle','unavailable'];
  const gallery=document.getElementById('gallery');
  for(const kind of kinds){
    const panel=document.createElement('article');panel.className='state-panel';
    const label=document.createElement('span');label.className='state-label';label.textContent=kind;
    panel.append(label,h.createEmptyState({kind}));gallery.append(panel);
  }
  const custom=document.createElement('article');custom.className='state-panel';
  const label=document.createElement('span');label.className='state-label';label.textContent='CUSTOM ACTION';const target=document.createElement('div');
  custom.append(label,target);gallery.append(custom);
  h.renderEmptyState(target,{kind:'empty',icon:'box',title:'Chưa có hóa đơn',description:false,
    action:{label:'Tạo hóa đơn',onClick:()=>h.renderEmptyState(target,{kind:'idle',title:'Đã nhận thao tác',description:'Sự kiện mẫu, không ghi dữ liệu.',icon:'document'})}});
  let dark=false;
  document.getElementById('theme').onclick=e=>{dark=!dark;h.setTheme(dark?'dark':'light');e.currentTarget.textContent=dark?'Chế độ sáng':'Chế độ tối'};
  let mode='empty';
  const grid=h.createGrid('#demo-grid',{
    height:370,columns:[{field:'id',title:'Mã đơn',width:90},{field:'name',title:'Khách hàng'},{field:'amount',title:'Giá trị',format:'{0:n0}'}],filterable:{mode:'row'},sortable:true,pageable:{refresh:true},
    dataSource:{serverPaging:true,serverFiltering:true,serverSorting:true,pageSize:20,
      transport:{read:{url:'/api/demo-empty-state',type:'POST',contentType:'application/json'},parameterMap:q=>JSON.stringify({...q,mode})},
      schema:{data:'data',total:'total',model:{id:'id',fields:{id:{type:'number'},name:{type:'string'},amount:{type:'number'}}}}},
    noRecords:{states:{empty:{title:'Chưa có đơn hàng',description:'Đơn hàng mới sẽ xuất hiện ở danh sách này.'},
      error:{action:{label:'Thử tải lại',onClick:()=>grid.dataSource.read()}}}}
  });
  for(const b of document.querySelectorAll('#grid-scenarios [data-mode]'))b.onclick=()=>{
    mode=b.dataset.mode;
    for(const a of document.querySelectorAll('#grid-scenarios [data-mode]'))a.setAttribute('aria-pressed',String(a===b));
    grid.dataSource.query({page:1,pageSize:20,sort:[],filter:mode==='filtered'?{field:'name',operator:'contains',value:'xyz'}:null});
  };
  h.createDropDownList('#demo-dd',{dataSource:[],optionLabel:'Chọn nhà cung cấp',emptyState:{title:'Chưa có nhà cung cấp',description:'Danh sách chưa có dữ liệu.'}});
  h.createMultiSelect('#demo-multi',{dataSource:[],placeholder:'Chọn loại chứng từ'});
  h.createComboBox('#demo-combo',{dataSource:[],placeholder:'Chọn địa điểm'});
  h.createAutoComplete('#demo-auto',{dataSource:['Giấy in','Bút bi','Bìa hồ sơ'],filter:'contains',placeholder:'Nhập tên mặt hàng'});
})().catch(console.error);
