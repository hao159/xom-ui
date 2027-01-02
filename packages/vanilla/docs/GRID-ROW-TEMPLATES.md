# Grid: mẫu hàng, dòng xen kẽ và hàng ghim (Alpha.47)

[Demo thực thi](../native-preview/grid-row-templates.html). Bản `npm run demo` đọc HTTP loopback, preview Pages chạy fixture nội bộ.

```js
createGrid('#orders', {
  dataSource: source,
  columns: ['id','customer','amount','status'],
  pinnable: true,
  rowTemplate: ({dataItem,signal}) => {
    const name = document.createElement('strong');
    name.textContent = dataItem.customer;
    const action = document.createElement('button');
    action.textContent = 'Xem đơn';
    action.addEventListener('click', () => showOrder(dataItem.id), {signal});
    return {cells:{customer:name,status:action}};
  },
  altRowTemplate: ({dataItem}) => ({
    className:'my-alternate-row',
    cells:{customer:dataItem.customer}
  }),
  pinnedRowTemplate: ({pinned}) => ({
    className:'my-pinned-row',
    cells:{status:pinned==='top'?'Ghim trên':'Ghim dưới'}
  })
});
```

- Mẫu hàng ghim ưu tiên, sau đó mẫu dòng lẻ (index logic 0-based), sau đó mẫu thường. Nếu không có mẫu riêng, dùng mẫu tương ứng còn lại; nếu callback đã chọn trả undefined thì dùng cell mặc định. Index của trang thường cộng offset; group header/footers chiếm vị trí logic; pin thay thứ tự hiển thị. Context gồm detached dataItem (kể cả draft), id, index, alternate, requested pin, visible columns và signal. Không sửa trạng thái nguồn qua context.
- Trả `cells` theo tên field đã cấu hình; key không có dùng render/format mặc định, null là trống, số/boolean hiển thị literal. Field ẩn bỏ qua; không mất mẫu khi đổi thứ tự hoặc bật cột. Node phải mới, rời DOM, cùng document, không dùng chung hai cell; chỉ Element/Text/DocumentFragment hợp lệ. Không thay TR/TD/Table, không chèn script hoặc active document/iframe. Chuỗi HTML luôn là text. Đây là API cho callback của ứng dụng tin cậy, không phải HTML sanitizer.
- `className` tối đa 8 token hợp lệ, không dùng prefix xv-. Có thể trả `dispose`, gọi đúng một lần khi hàng được vẽ lại, thay nguồn, mở inline editor hoặc hủy Grid. Signal abort cùng lúc. Không gọi API đột biến đồng bộ trong callback/disposer, không trả Promise. Invalid result dùng toàn bộ row mặc định, báo onError và status; không phá identity hoặc các cell hợp lệ khác.
- Grid giữ TR/TD, typed ID, UID (ở mode hỗ trợ), pin/selection/focus/editor/detail, row height/window; export vẫn lấy raw data. Pinned callback dùng pin được yêu cầu kể cả khi sticky tạm ngưng do thiếu chiều cao. Row pinning vẫn nonvirtual, loaded flat page. Với virtual, cell content bị giới hạn chiều cao như hàng mặc định.
- Phạm vi partial: không nhận Kendo template string, HTML TR tùy ý, colspans, sửa DOM cấu trúc hoặc Kendo pinned HTML input. Callback độc lập, không sao chép mã thương mại.

Tham chiếu công khai: [rowTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/rowtemplate), [altRowTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/altrowtemplate), [pinnedRowTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/pinnedrowtemplate).

## Alpha.194 — Explicit HTML cells

Use `rowTemplate: {className:'my-row', htmlCells:{customer:'<strong>#: customer #</strong>'}}` (also supported for `altRowTemplate` and `pinnedRowTemplate`). The bounded native safe template compiler emits literal scalar text for both interpolation spellings. `context.pinned` and the other plain scalar context fields are available. No expressions, table structure, reserved xv- classes, images, events, URLs or scripts. Template maps are validated and compiled before mounting or reading the source. Reorder/hide keeps canonical field association, while native UID/pin/selection/edit and raw exports are unchanged. Callback mode still works without any behavioral change.

## Alpha.229 — Direct structural TR template

A native string or synchronous callback returning a string can now provide a single safe `<tr><td>…</td></tr>` (ordinary, alternate or pinned). Static strings bind TDs to canonical configured columns, callback strings bind TDs to visible columns. The Grid builds its owned TR/TD using validated classes, titles, aria-label and safe cell fragments, so typed identity, actual UID, native actions, editing and exports remain authoritative. Optional `data-uid="#: context.uid #"` is accepted as a binding marker; callback literal UID must match the existing Grid-owned UID. The template never assigns identity itself. Static malformed/unsafe structure fails before mount/read; callback errors fall back to the complete default row and notify onError. Both interpolation spellings emit escaped scalar text; no arbitrary attributes, active URLs/events, nested tables, expressions or reserved xv- classes. A229 requires one TD per column; spanning cells and pinned default-row HTML are later work.

## Alpha.230 — Actual structural colspan

Regular and alternating direct TR strings or callback strings can include actual `<td colspan="2">` covering consecutive leaf fields. All spans must be positive integers (max 256) and exactly cover the canonical static or current callback field sequence. Static groups stay associated with their original fields as independent columns reorder, and fully hidden groups disappear. If a span is partly hidden, reordered non-contiguously, or used with stacked layout, cell selection/fill, inline/incell editors or pinned/sticky columns, the whole template safely falls back to the native row and reports an error; no partial template or guessed association. Restoring the layout restores the template. Native row selection, popup editing, row pin controls, raw exports and continuous bounded virtual row rendering preserve ownership, typed UID and geometry. Arbitrary executable markup/template grammar is not supported. This closes the applicable native regular and alternate row-template API contracts.

## Alpha.231 — Native pinned default row HTML

`pinnedRowTemplate: ({row,dataItem}) => row.replace('<tr','<tr style="background-color:#ffe0e0"')` customizes the actual default regular/alternate safe presentation of a requested pinned row. The lazily evaluated `row` contains the current Grid-owned UID, visible columns, safe rendered content/classes/colspans and bounded labels; native pin/edit/detail controls and DOM listeners are not serialized, because Grid builds those once on the owned row. Arbitrary application Nodes outside the safe presentation subset become literal text in the HTML projection. Legacy callbacks not accessing row do not evaluate regular/alternate callbacks. The lazy default is cached during synchronous callback, then the unused getter retires; temporary base template sessions are aborted/disposed. Previously rendered data (including hash tokens) stays literal in a returned string derived from row, rather than being interpreted again.

Direct row and TD styles accept only validated bounded color/background-color, font weight/style, text alignment and text decoration; no geometry, URL, arbitrary properties, CSS variables or important overrides. Invalid markup or incompatible colspan falls back to complete native cells. Pinned row identity, selection, top/bottom transitions, unpin, popup edit, raw exports and verified source scope remain native. No new remote pinning/virtual pin capability or unsafe markup is implied. This closes the applicable pinnedRowTemplate API.
