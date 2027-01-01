# Tùy chỉnh lựa chọn và định vị giá trị

Alpha.14 thêm index mapping có xác minh cho DropdownList/MultiSelect remote scroll, và bộ option UI native. Thử `/demo/choices.html` → HTTP định vị ID hoặc Tùy chỉnh.

## Định vị đúng item đã chọn

```js
const widget = createDropDownList('#product', {
  value:98765,
  paged:{
    pageSize:50,scroll:true,autoLocate:true,
    read:readProductRange,
    resolveValues:resolveProductLabels,
    locateValue:async(value,q,signal)=>{
      const response=await fetch('/api/products/locate',{
        method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({...q,value}),signal
      });
      if(!response.ok)throw Error('HTTP '+response.status);
      return response.json(); // { index: 98764, revision: q.revision }
    }
  }
});
```

`locateValue` nhận typed ID, empty-term query snapshot và revision, trả index zero-based hoặc null nếu không có, revision bắt buộc khớp. First confirmed page mới gọi mapper, không dùng vị trí do server đoán để đổi value. Request target range; chỉ highlight sau khi loaded item có đúng typed ID, không phát change. Nếu index không khớp, báo onError, bỏ highlight và trở về viewport trước. Không tải trang trung gian. Auto locate chỉ khi mở popup chưa gõ search, DropdownList hoặc ID đầu tiên của MultiSelect; disabled selected item không active. `autoLocate:false` tắt tự động, `locateSelected():Promise<boolean>` gọi explicit khi popup đã mở và empty term. `getRangeState().locating` cho biết lookup/verification đang chạy. Tôn trọng thao tác người dùng: gõ, cuộn, keyboard, pointer, đổi selection/source, close/destroy hủy mapper và không có late jump. Timeout theo range config. AutoComplete/ComboBox hiện là text modes, chưa native ID mapping kiểu Kendo.

Mapper xử lý index; resolver Alpha.12 xử lý label. Cần backend đảm bảo cùng snapshot/revision, thứ tự ổn định, phân quyền và typed ID. Ví dụ fixture thật 100k, không phải production data.

## UI options

```js
createMultiSelect('#items',{
  items:[{value:1,label:'Trà'},{value:2,label:'Cà phê'}],
  size:'large', rounded:'large',fillMode:'outline',
  clearButton:true, downArrow:false, inputMode:'search',
  autoClose:true, checkboxes:true, selectAll:true, maxSelected:10,
  messages:{clear:'Xóa mục',open:'Mở lựa chọn',noData:'Không tìm thấy'},
  headerTemplate:'Danh mục thức uống',
  footerTemplate:()=>document.createTextNode('Chọn để thêm'),
  noDataTemplate:'Không có kết quả',
  itemTemplate:item=>{const n=document.createElement('strong');n.textContent=item.label;return n},
  tagTemplate:item=>item.label,
  onDeselect:item=>item.value!==1,
  onSelectAllChange:e=>console.log(e.ids)
});
```

- `size`: small/medium/large, mobile compact but usable; `rounded`: none/small/medium/large/full; `fillMode`: solid/outline/flat. Only control style, no dependency or global CSS override.
- `clearButton` shows an explicit clear action when nonempty. `clear(emit=true)`: null for dropdown, [] multi, empty string text. Readonly/disabled guards. Multi veto on any onDeselect keeps entire selection unchanged. `downArrow:false` hides icon, input click and keyboard still open. `inputMode` validated browser attribute. `autoBind:true` eager read/current items on init; default false for compatibility, open refreshes. `autoClose:true` in multi closes after successful user list choice/deselection; default false.
- `messages` custom noData/loading/retry/clear/open/remove/pagePrev/pageNext strings. NoData default native SVG icon. Header/footer static string/Node or no-arg renderer. NoData template static or no-arg renderer; itemTemplate/template and multi tagTemplate callback gets a cloned Choice. Exactly one itemTemplate or template; don't supply both. Strings inserted as text; DOM Node cloned, no raw HTML evaluator and no jQuery template language. App-supplied Node is trusted application content. Interactive template event handlers not cloned. Original raw record template context remains a migration gap.
- Multi `checkboxes` uses checkmark with existing role=option/aria-selected, no nested checkbox focus. `deselect(id,emit=true)` cancellable by `onDeselect`, used for chips/backspace/list toggles. Programmatic setValue remains direct setter, no selection veto. `selectAll:true` shows explicit loaded-item action; disabled rows excluded. `selectAllLoaded(selected=true)` applies only current filtered local result, remote page, or verified loaded viewport/overscan. Never selects all remote records; max 2,000 eligible loaded items per bulk action; legacy paged max200 IDs, explicit maxSelectedItems numeric or null now supports larger selection; validates application cap and every select/deselect veto before changing values. One change and onSelectAllChange event with changed typed IDs/loaded count. Keeps selected outside loaded range. Clear/remove/selection disabled/readonly checked.

Browser tests: real HTTP mapper 100k, selected numeric vs string ID, bad index/revision/row/absent, delayed query/manual scroll cancellation, mobile touch; custom templates and literal markup safety, actual clear/autoclose/control appearance, multi veto and bounded loaded bulk. Not full nested Kendo API parity; remaining value templates, full cascade/data adapters, and cross-browser/physical devices.

**Source-wide selection (Alpha.201):** `selectAll:true, selectAllScope:"source"` includes filtered-out eligible records in a complete local source (up to 100,000) or a verified complete bounded remote page/range. A changed revision or incomplete remote source refuses default selection; the preventable `selectAllChange` event supports explicit application policy. `selectAllLoaded()` and the default loaded behavior remain unchanged.
