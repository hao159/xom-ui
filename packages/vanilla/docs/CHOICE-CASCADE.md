# Lựa chọn phụ thuộc (Cascade)

Alpha.15 bổ sung liên kết native giữa các ChoiceWidget. Khi khóa cha đổi, con và chuỗi con sâu hơn tự xóa lựa chọn cũ, abort đọc lookup/page/range/label/index mapper, bỏ cache cũ; cha rỗng thì con disabled. Không giả lập lựa chọn đầu tiên hay phát change giả. Alpha.109 bổ sung sự kiện canonical change cho reset thật do cha đổi giá trị đã commit. Demo `/demo/cascade.html`: local chain và HTTP 100.000 records chia theo typed parent, Pages preview local.

```js
const parent=createDropDownList('#group',{
  dataSource:[
    {id:0,name:'Nhóm số',region:{key:0}},
    {id:'0',name:'Nhóm chuỗi',region:{key:'0'}}
  ],
  dataValueField:'id',dataTextField:'name',retainRecords:true
});
const child=createDropDownList('#product',{
  cascadeFrom:parent,
  cascadeFromParentField:'region.key',
  cascadeFromField:'parent.key',
  dataSource:[
    {id:1,title:'Trà',parent:{key:0}},
    {id:2,title:'Cà phê',parent:{key:'0'}}
  ],
  dataValueField:'id',dataTextField:'title',
  onCascade:e=>console.log(e.parentValue,e.reason)
});
parent.setValue(0); // only Trà
parent.setValue('0'); // only Cà phê, child.value() reset
```

## Khóa typed và lifecycle

- `cascadeFrom`: native parent ChoiceWidget instance, không global selector ID/jQuery. Parent là single-valued dropdown hoặc text choice, không multi array. `cascadeFromField` là own-property dotted path (default parent dataValueField, hoặc value); cấm prototype traversal. Không có parent hoặc parent bị destroy → con blocked. Số 0 hợp lệ, string "0" khác số 0; null/empty string không có parent.
- Local child cần mapped `dataSource` raw records để đối chiếu trường quan hệ; chỉ những item có đúng typed parent key mới xuất hiện. Nếu parent có `cascadeFromParentField`, parent cần `retainRecords:true` để giữ raw local record. `getRecord(value?)` lấy clone (không expose source mutable), trả undefined nếu chưa có raw record. Không tự fetch raw record remote. Nếu source metadata thay đổi cùng ID, dependents re-evaluate actual key.
- Text parent ComboBox/AutoComplete: exact unique known label resolves typed item ID; custom text blocked mặc định. `cascadeOnCustomValue:true` cho phép dùng custom text scalar nếu không có selected known item. Cấu hình trên parent (tương tự Kendo), child có thể override rõ ràng. Nếu cascadeFromParentField trùng dataValueField, dùng typed selected ID/custom scalar mà không cần raw record. Duplicate labels are ambiguous and blocked. Parent field khác dataValueField phải có raw record. Text child vẫn có native text semantics; không coi custom text là verified record ID.
- `subscribeValue(fn)` nhận cloned current value mỗi lần value thay đổi kể cả setValue(...,false), và khi source metadata đổi; trả unsubscribe. Legacy onChange vẫn không tự phát khi cascade clear. Với DropDownList/ComboBox, canonical `change(event)` phát đúng một lần khi lựa chọn con thật sự đổi vì cha commit giá trị mới (tương tác hoặc setter chủ động), `source:'cascade'`; setter của cha vẫn im lặng ở event của chính cha. Không phát lúc bind đầu, source/metadata refresh, no-op, provider trả stale hoặc destroy. `onCascade({field,parentValue,reason})` reason bind/change/destroy/source: binding ban đầu, parent key đổi, parent destroy, hoặc thay source. Nếu hai parent records có cùng effective key, không reset con không cần thiết. Cấp con kế tiếp tự cập nhật qua subscription.
- Parent key mới luôn clear dependent selection, close popup, reset search/offset/revision and abort stale requests. Giữ disabled riêng do app đặt bằng enable(false); parent có giá trị lại không tự bật nếu app disable. Khi empty parent, refresh/search không gọi provider. `setValue` dropdown/multi child chỉ cho ID đã xác minh trong local filtered source hoặc current scoped loaded/known choices; remote default ID chưa verified bị clear. Không dùng resolver vô điều kiện để chọn ID thuộc nhóm khác. Data backend vẫn chịu trách nhiệm auth và validate.
- `setDataSource` thay mapped records hoặc scoped remote provider, validate trước, reset cache, giữ local selection nếu thuộc nhóm mới; remote unverified selection clear. Với cascade cần dùng setDataSource thay vì setItems không có quan hệ. Destroy child tự unsubscribe parent.

## HTTP provider

```js
const child=createDropDownList('#product',{
  cascadeFrom:parent,cascadeFromField:'groupId',
  paged:{
    pageSize:50,scroll:true,
    read:async(q,signal)=>{
      const params=new URLSearchParams({
        group:JSON.stringify(q.cascade.value),field:q.cascade.field,
        term:q.term,offset:String(q.offset),take:String(q.take),
        filter:q.filter,ignoreCase:String(q.ignoreCase)
      });
      if(q.revision)params.set('revision',q.revision);
      const response=await fetch('/api/products?'+params,{signal});
      if(!response.ok)throw Error('HTTP '+response.status);
      return response.json(); // verified rows,total,revision for this parent
    }
  }
});
```

`ChoiceQuery.cascade` là explicit descriptor field/value, không interpolate SQL. Provider `read(term, signal, cascade?)` legacy nhận tham số 3; `paged.resolveValues(values,signal,cascade?)` nhận scoped context; index mapper receives query including cascade. Scope server chooses, verifies typed parent, limits/auth and stable revision. SDK verifies page/range and abort identity, not semantic relationship of arbitrary server-projected rows. On parent change a previous response is ignored even if provider ignores abort.

Kiểm thử Chromium local 3-level chain, typed IDs/retained parent field, metadata swap/destroy, silent setValue guard, legacy callback/custom text, real HTTP 100k scope split with rapid parent change and stale response, jump final row, mobile touch; unsafe paths rejected. Native DataSource instance adapter and raw remote records still separate gap. Firefox/WebKit, production backend and physical devices not verified.

Xem [API Alpha.109](API.md#alpha109--dropdownlist--combobox-canonical-change) để dùng canonical callback, phân biệt legacy onChange, thứ tự callback và cách tránh đăng ký trùng.
