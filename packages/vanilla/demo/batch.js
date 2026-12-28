import {DataSource,createGrid} from '/dist/index.js';
let fault='',nextID=10001;
const read=async(query,signal)=>{const response=await fetch('/api/batch/rows',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(query),signal});if(!response.ok)throw Error('Read failed');return response.json()};
const commit=async(request,signal)=>{const response=await fetch('/api/batch/commit'+fault,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(request),signal});if(!response.ok)throw Error('Commit reply unavailable');return response.json()};
const autoSync=new URLSearchParams(location.search).get('auto')==='1';
const ds=new DataSource({read,commitBatch:commit,batch:true,autoSync,pageSize:5,aggregate:[{field:'amount',aggregate:'sum'}]});
const requested=new URLSearchParams(location.search).get('mode');const mode=requested==='popup'||requested==='inline'?requested:'incell';
const grid=createGrid('#grid',{dataSource:ds,columns:[{field:'id',title:'Mã',type:'number',width:85,editable:false},{field:'name',title:'Tên đơn',width:200,required:true},{field:'city',title:'Thành phố',width:150},{field:'amount',title:'Số tiền',type:'number',width:120}],height:360,pageable:{pageSizes:[5,10,20],buttonCount:5,input:true,refresh:true},search:{fields:['name','city']},editable:{mode,create:()=>({id:nextID++,name:'Đơn nháp',city:'Hà Nội',amount:0}),validate:r=>r.amount<0?{amount:'Số tiền phải không âm'}:null},onCellClose:e=>{document.getElementById('events').dataset.phase=e.phase},onError:e=>{document.getElementById('events').textContent=e.message}});
document.getElementById('lose').onclick=()=>{fault='?lose=1';document.getElementById('mode').textContent='Mất phản hồi sau commit'};
document.getElementById('normal').onclick=()=>{fault='';document.getElementById('mode').textContent='Bình thường'};
if(autoSync){document.querySelector('h1').textContent='Tự lưu thay đổi qua máy chủ';const hints=document.querySelectorAll('.hint');hints[0].textContent='Mỗi lần sửa, thêm hoặc xóa được tự lưu bằng một giao dịch xác nhận. Không cần bấm lưu lô.';hints[1].textContent='Nếu mất phản hồi, bản nháp được giữ nguyên; thử lại cùng mã giao dịch để xác minh, không ghi trùng.'}
window.batchDemo={ds,grid};
