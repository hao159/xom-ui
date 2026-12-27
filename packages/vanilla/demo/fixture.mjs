export const statuses=['Mới','Đang xử lý','Hoàn tất','Đã hủy'];
const names=['Nguyễn Hảo','Trần Mai','Lê Khánh','Phạm Lan','Võ An','Đỗ Thảo','Bùi Linh','Huỳnh Tâm','Trịnh Hương','Tạ Nam','Phan Ngọc','Đặng Hà'];
const regions=['Hồ Chí Minh','Đà Nẵng','Hà Nội','Cần Thơ','Huế','Đà Lạt'];
export function orders(count){return Array.from({length:count},(_,i)=>({id:i+1,customer:names[i%names.length],city:regions[Math.floor(i/3)%regions.length],status:statuses[Math.floor(i/7)%statuses.length],amount:(i%91+1)*12000,date:new Date(2026,11,1+(i%27),8+(i%10),i%60),paid:i%3!==0}))}
