const customers=['Nguyễn Minh Anh','Phạm Thị Bảo Trâm','Trần Đức Huy','Lê Ngọc Mai','Đặng Gia Hân','Võ Quang Vinh','Huỳnh Tuấn Kiệt','Bùi Khánh Linh','Đỗ Hoàng Nam','Ngô Hồng Nhung'];
export const branches=['TP. Hồ Chí Minh','Hà Nội','Đà Nẵng','Cần Thơ'];
export const statuses=['Mới','Đang xử lý','Hoàn thành','Đã hủy'];
export function makeOrders(n=1000){
 return Array.from({length:n},(_,i)=>({id:i+10001,customer:customers[i%customers.length]+' '+(Math.floor(i/10)+1),branch:branches[i%4],status:statuses[(i*7+Math.floor(i/4))%4],date:new Date(2026,11,1+(i%26),8+(i%10),i%60).toISOString(),amount:45000+((i*1379)%850)*1000,quantity:1+(i%8),paid:i%3===0,notes:i%5===0?'Giao tận nơi':''}));
}
