# Choice — tiền tố, hậu tố, chip và nhãn rỗng

Demo: `demo/choice-adornments.html`.

```js
const products = createMultiSelect('#products', {
  items:[{value:1,label:'Trà sen'},{value:2,label:'Bánh mì'}],
  prefixOptions:{icon:'search'}, suffixOptions:{text:'món',separator:false},
  summarizeAfter:1, tagMode:'multiple', value:[1,2]
});
const city = createDropDownList('#city', {
  items:[{value:0,label:'Hà Nội'},{value:'0',label:'Đà Nẵng'}],
  optionLabel:{label:'Chưa chọn'},
  optionLabelTemplate:'— Chọn hoặc bỏ chọn —',
  valueTemplate:item=>`Địa điểm: ${item.label}`,
});
```

## Adornments

`prefixOptions` / `suffixOptions` cho MultiSelect, AutoComplete, ComboBox (native cũng có thể dùng với DropDownList). Dùng cấu hình chung [InputAdornment](INPUT-ADORNMENTS.md): text, 12 SVG bản địa/3 variant hoặc SVG DOM tĩnh, template trang trí clone/inert, separator mặc định true. Với nút hoặc widget lồng tương tác, opt-in render(ctx) trả DOM mới; ctx.own quản lý lifecycle, trạng thái và popup, callback app chịu trách nhiệm nghiệp vụ. Chuỗi vẫn literal, không thực thi HTML. Controls con không tự tham gia form. MultiSelect giữ chip trên hàng riêng; thử desktop, touch 390/320px và adaptive. Không tuyên bố mọi template/icon Kendo tương đương.

## Chip tóm tắt

- `summarizeAfter:2`: khi vượt 2 giá trị, giữ 2 chip đầu và thêm chip +N. Số nguyên 0–10000; 0 tóm tắt toàn bộ.
- `summarizeAfter:null` (hoặc bỏ qua) giữ tất cả chip. `tagMode:'single'` luôn dùng một chip đếm; `'multiple'` mặc định.
- Nhấn chip đếm để xem chip riêng trong vùng có cuộn; nhấn Thu gọn để trở lại. Không thay đổi dữ liệu, không phát change khi chỉ mở/thu. Vẫn dùng onDeselect/veto, maxSelected và ID typed; 0 khác "0". Readonly cho xem nhưng không xóa; disabled khóa thao tác.
- `tagTemplate` vẫn dùng cho chip riêng. Chip đếm dùng nội dung native; chưa callback ngữ cảnh tổng số theo Kendo. Khi xóa chip hoặc clear ở màn nhỏ không tự mở lại dialog.

## DropDownList

- `optionLabel` nhận string không rỗng, `{label:string}` hoặc mapped model (xem bên dưới). Mục rỗng luôn có giá trị native null, không tạo ID giả hoặc thay đổi số dòng đã tải. Nó nằm cố định đầu popup, không chiếm index, không ảnh hưởng total/posinset của remote range. Cả khi không có kết quả, lựa chọn rỗng vẫn dùng được.
- Nhấn mục rỗng hoặc dùng Alt+ArrowUp rồi Enter để bỏ chọn. ArrowDown từ control chưa mở có thể tới mục rỗng rồi tới dòng đầu; ArrowUp từ dòng đầu quay lại mục rỗng. onChange chỉ khi giá trị thay đổi. Đây là hành vi clear, không gửi onSelect một dataItem giả.
- `optionLabelTemplate` nhận text, Node trang trí hoặc callback `(context)`; popup và closed label dùng cùng model tách riêng, callback cũ không tham số vẫn hợp lệ. `valueTemplate` nhận text/Node/callback `(item, context)` khi unfocused; với mapped label, nếu khai báo cả hai thì `valueTemplate` dùng cho closed value, `optionLabelTemplate` dùng popup. Legacy string/`{label}` giữ closed placeholder cũ. Khi tương tác quay lại ô nhập thật. Trình bày không thay đổi ID/value.
- Model ánh xạ phải là plain bounded data (không getters, functions, prototype đặc biệt hoặc cycle). Không hỗ trợ arbitrary Kendo HTML/template language hay thay đổi null convention. Nếu app tự đặt name cho input, FormData đọc text của input; lấy ID qua `value()` để gửi dữ liệu nghiệp vụ.

Tham khảo hành vi public: [summarizeAfter](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/summarizeafter), [tagMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/multiselect/configuration/tagmode), [templates](https://www.telerik.com/kendo-jquery-ui/documentation/controls/dropdownlist/templates). Không dùng triển khai hoặc asset thương mại.


## Alpha.147 · Model nhãn riêng, cùng bộ template cho Grid

```ts
const payment = createDropDownList('#payment', {
  dataTextField: 'info.title', dataValueField: 'code', retainRecords: true,
  dataSource: [
    {code: 0, info: {title: 'Tiền mặt', badge: 'Mã số'}},
    {code: '0', info: {title: 'Chuyển khoản', badge: 'Mã chuỗi'}},
    {code: '', info: {title: 'Mã rỗng thật', badge: 'Bản ghi thật'}}
  ],
  optionLabel: {code: '', info: {title: 'Mọi phương thức', badge: 'Không giới hạn'}},
  optionLabelTemplate: context => context.label,
  valueTemplate: (item, context) => {
    const label = document.createElement('strong');
    label.textContent = item.label;
    if (context.kind === 'optionLabel') label.className = 'muted';
    return label;
  }
});
payment.getOptionLabel(); // { label, value: null, modelValue: '', model }
payment.value();          // null, never the optionLabel model's code
payment.dataItem();       // undefined; synthetic label is not a record
```

- `ChoiceOptionLabelContext` contains `label`, canonical `value:null`, `modelValue` and detached `model` (null for string). Mapped model uses the configured text/value own-property paths, or canonical `label/value` if no fields supplied. The model value can be numeric 0 or empty string; it is **only presentation metadata**, not selection identity. Real typed 0, string "0", empty string and null are distinct. The model is a bounded data snapshot (depth 8, 512 nodes, array max128, individual text max4096 and total 32768 UTF-16 units); safe nested plain values and finite Date supported. No property accessor execution or prototype keys.
- `optionLabelTemplate(context)` includes `view:'option'|'value'`. `valueTemplate(item,context)` keeps the first projected Choice argument; second context has `kind:'item'|'optionLabel'|'unresolved'`, actual `value` and `model`. For mapped empty label, first item's value is the configured **model metadata**, second context and committed widget value remain null. For actual selected item the model is the opted-in retained local record (or null without one). No implicit remote raw model lookup; unresolved IDs are explicitly marked. Mutation of input object or template context never mutates the widget.
- String output is literal even if it looks like HTML. Native Node output is copied as bounded inert text/formatting (span, strong, div, small, etc.) or validated native SVG; supported text/color styles and classes, no scripts, resource URLs, custom elements, IDs, form fields or inline event handlers. Static invalid nodes fail before mount; callback failures show label fallback, call onError when provided; stale/reentrant result cannot repaint a newer value. For interactive input extensions use owned adornment factories, not presentation templates.
- `getOptionLabel()` returns a fresh detached snapshot, never appears in `dataItem()`, real count/items, remote ARIA positions, business identity, binding or getRecord. It remains selectable when the real list has no rows, preserving the prior Xóm UI null convention.

Shared Grid options are restricted presentation presets. A native items/boolean editor may use `choiceEditor`; a native boolean condition uses `choiceFilter` for both inline and menu. Other filters stay on their existing widgets. No value, source, event overrides or executable config accepted; authored template callbacks are explicit and the Grid retains its field value/validation. Optional editor can save null; required rejects null, but a real empty-string business ID is valid. Boolean filter header and single menu condition treat null as clear, `false` as a real boolean filter, including remote requests; veto restores the old UI value. Two-condition menus still require both values.

```ts
columns: [
  {field:'payment',items:[{value:0,label:'Tiền mặt'},{value:'',label:'Mã rỗng thật'}],
   choiceEditor:{optionLabel:{label:'Chưa chọn',value:'',badge:'Không có giá trị'}}},
  {field:'paid',type:'boolean',
   choiceFilter:{optionLabel:{label:'Tất cả',value:'false',badge:'Xóa điều kiện'}}}
]
```

Demo: `demo/choice-adornments.html?mapped=1`. Public behavior reference: [optionLabel](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/optionlabel), [optionLabelTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/optionlabeltemplate), [valueTemplate](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/dropdownlist/configuration/valuetemplate). Mapped record and template contexts are implemented independently; those Kendo umbrella members remain partial because Kendo's string/HTML template syntax, raw model and empty/index conventions are not interchangeable with the native safety contract.

### Safe HTML presentation migration (preview)

For applications migrating markup templates, use the opt-in `htmlTemplates` choice
option or the reusable `safeHtmlTemplate(markup)` factory. Existing string
templates remain literal (and existing DOM factories retain their behavior).

```ts
import { createDropDownList, safeHtmlTemplate } from '@hao159/xom-ui-vanilla';

createDropDownList('#customer', {
  items: [{ value: 1, label: 'Hảo', group: 'Khách VIP' }],
  htmlTemplates: {
    headerTemplate: '<strong>Khách hàng</strong>',
    template: '<b class="customer-name" title="#: label #">#: label #</b>',
    groupTemplate: '<small>#: group #</small>',
    fixedGroupTemplate: '<strong>#: group #</strong>',
    footerTemplate: '<small>#: total # kết quả</small>',
    noDataTemplate: '<em>Không có kết quả</em>'
  },
  prefixOptions: { htmlTemplate: '<strong>KH</strong>' },
  suffixOptions: { htmlTemplate: '<small>VIP</small>' }
});
// Equivalently: template: safeHtmlTemplate('<b>#: label #</b>')
```

The ten accepted choice slots are `template`, `itemTemplate` (alternatives),
`tagTemplate` (MultiSelect), `headerTemplate`, `footerTemplate`,
`groupTemplate`, `fixedGroupTemplate`, `noDataTemplate`,
`optionLabelTemplate` and `valueTemplate` (DropDownList). Do not configure
the same slot both ways. The shared prefix/suffix `htmlTemplate` option is
also usable with NumericTextBox and choice inputs.

Markup is bounded to 16 KiB, 256 nodes and depth 16, and only basic
presentation tags and class/title/aria-label/aria-hidden attributes are
accepted. No images, links, inline CSS, custom elements, script, handlers,
forms or expressions. `#: path #` and `#= path #` both emit text, never raw
HTML. Own scalar fields can be referenced directly; `item`/`data`,
`record` (explicitly retained original data), `context`, and `group`
are available according to the slot. The factory returns fresh DOM each
time; no getter is invoked. Unsupported paths/markup fail closed; unknown
data fields render empty. Use an existing native DOM factory for interactive
content; arbitrary Kendo template expressions and general HTML remain partial.
