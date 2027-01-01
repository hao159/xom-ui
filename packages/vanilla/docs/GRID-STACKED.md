# Grid dạng bảng hoặc thẻ (Alpha.49)

[Demo Grid dạng thẻ](../native-preview/grid-stacked.html). Local server dùng HTTP fixture, preview Pages dùng fixture nội bộ.

```js
const grid = createGrid('#orders', {
  dataSource: source,
  columns: ['id','customer','amount','status'],
  dataLayoutMode: 'stacked',
  stackedLayoutSettings: {cols: 3},
  adaptiveMode: 'auto',
  selectable: 'single',
  filterMode: 'menu',
  pageable: true,
  editable: {mode: 'popup'}
});
// Switch the same source/record view, no extra read.
grid.setDataLayoutMode('columns');
grid.setDataLayoutMode('stacked', {cols: [120, {width:'2fr'}]});
```

- Mặc định `dataLayoutMode:'columns'`. Chế độ `stacked` dùng chính TR/TD, record ID/UID, nguồn dữ liệu, pager, filter, sort/group, detail, selector, trạng thái loading/empty/error và editor của Grid; không dựng bảng ẩn song song hay clone dữ liệu. Mỗi record là thẻ chứa label và value theo cột hiện hữu, footer tổng hợp có label, các điều khiển sắp xếp/menu/lọc vẫn ở header. Khi filterMode row/both, input lọc nằm cùng ô header; không sinh hàng lọc trùng. Bật tắt và đổi thứ tự cột có hiệu lực, row template vẫn hoạt động.
- `stackedLayoutSettings.cols` mặc định 2, nhận số nguyên 1–8 (track đều) hoặc mảng 1–8 widths: số px 20–2000, chuỗi px/fr/% trong giới hạn, hoặc object có duy nhất width. Không cho raw CSS, URL, minmax tùy ý hay key lạ. Khi đủ chỗ, width px được giữ chính xác, fr chia phần còn lại; phần trăm theo chiều rộng track khả dụng. Container hẹp tự giảm số track (tối thiểu một) và co tỷ lệ khi tổng độ rộng cố định vượt chỗ; một track luôn chiếm đầy chiều rộng. Không cuộn ngang ở khung mobile chuẩn; text được xuống dòng.
- `getDataLayoutMode()`, `setDataLayoutMode(mode,settings?)` đổi layout mà không re-read hoặc thay DataSource; selection, query, raw export và UID giữ nguyên. Không đổi trong editor đang mở, mutation, source/state restore hoặc binding pause. Chế độ hiển thị và track không được lưu trong getState hiện tại; ứng dụng có thể lưu riêng thiết lập này. Draft đã xếp hàng vẫn là dữ liệu nguồn, không bị hủy. 
- Giới hạn hiện tại (partial): stacked chỉ cho paged/nonvirtual; không row pin/reorder, column pin, grouped/virtual cell range, manual row height; cột có thể reorder bằng API/menu nhưng không drag hoặc resize theo chiều rộng trong stacked. Các kết hợp không hỗ trợ bị từ chối rõ. Column layout giữ hành vi hiện có.
- Kiểm thử browser Chromium desktop và giả lập mobile: computed track, resize, no overflow, ID/UID/selection, keyboard, inline/popup edit, actual HTTP pager, group/detail, filters, raw export và guard; chưa chứng nhận mọi browser/thiết bị thật.
- Nguồn tham chiếu công khai: [dataLayoutMode](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/datalayoutmode), [stackedLayoutSettings](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/grid/configuration/stackedlayoutsettings), [stacked display](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/appearance/stacked-display-mode). Implement độc lập.

## Alpha.232 — Stacked cell selection

Stacked cards now support the documented native cell selection modes, including `selectable:{mode:'cell',cellAggregates:true}` and multiple cells. Actual owned TDs have gridcell roles, selection state and visible background/focus; same typed record/field identity, logical rectangular selection, mouse drag, touch selection, veto, detached aggregates/status text and mapped clipboard values. Switch between columns and stacked on the same settled page without losing selected cells, UID or issuing a read; hiding fields or paging prunes selection. Existing row selection, popup/inline editors and legacy column mode remain. Selection is still a verified flat nonvirtual page; no grouped/virtual cell ranges or row pin/row reorder/manual row-height combinations.

## Alpha.233 — measured visual tracks and keyboard

Documented count and mixed width-array forms are native (numeric pixels, px/fr/% strings, single width objects). Dense own-data properties only, no getters, extra keys or sparse arrays. The measured responsive count drives actual Arrow movement in owned cells and explicit native current navigation: horizontal stays within visual line (including RTL), vertical crosses card lines/records and header. One track moves vertically by field; normal columns retain traditional row movement. Keyboard selection still uses canonical typed record/field rectangles. Unsupported stacked pin, virtual and row geometry combinations remain explicitly partial.
