export const statuses=['Mới','Đang xử lý','Hoàn tất','Đã hủy'];
const names=['Nguyễn Hảo','Trần Mai','Lê Khánh','Phạm Lan','Võ An','Đỗ Thảo','Bùi Linh','Huỳnh Tâm','Trịnh Hương','Tạ Nam','Phan Ngọc','Đặng Hà'];
const regions=['Hồ Chí Minh','Đà Nẵng','Hà Nội','Cần Thơ','Huế','Đà Lạt'];
export function orders(count){return Array.from({length:count},(_,i)=>({id:i+1,customer:names[i%names.length],city:regions[Math.floor(i/3)%regions.length],status:statuses[Math.floor(i/7)%statuses.length],amount:(i%91+1)*12000,date:new Date(2026,11,1+(i%27),8+(i%10),i%60),paid:i%3!==0}))}

// Synthetic approval requests only; no production records or identifiers.
export function approvalRows(){return [
 ...Array.from({length:6},(_,i)=>({id:i+1,title:'Đề nghị mẫu '+(i+1),status:'Pending',amount:(i+1)*100000})),
 ...Array.from({length:4},(_,i)=>({id:i+7,title:'Đề nghị mẫu '+(i+7),status:'Approved',amount:(i+7)*100000})),
 ...Array.from({length:2},(_,i)=>({id:i+11,title:'Đề nghị mẫu '+(i+11),status:'Rejected',amount:(i+11)*100000}))
]}
