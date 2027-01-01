# Popup — vị trí, kích thước và chuyển động

Dùng chung cho DatePicker, DateTimePicker, DropDownList, MultiSelect, AutoComplete và ComboBox. Demo: `demo/popup-options.html`.

```js
const picker = createDropDownList('#country', {
  items: [{value:1,label:'Việt Nam'},{value:2,label:'Một tên địa phương rất dài'}],
  autoWidth:true,
  popup:{origin:'bottom right',position:'top right',maxHeight:300},
  animation:{open:{effects:'fadeIn',duration:100},close:{effects:'fadeOut',duration:80}}
});
```

- `popup.width` / `maxHeight`: số CSS pixel trong khoảng 32–10000, tự giới hạn theo viewport; mặc định theo anchor và khoảng trống.
- `origin` là điểm neo trên control; `position` là điểm của popup gắn vào neo. Mỗi giá trị gồm trục dọc top/center/bottom và trục ngang left/center/right. Tự fit vào viewport, lật lên/xuống khi đủ chỗ.
- `autoWidth` (bốn choice): dùng chiều rộng nội dung đã tải, tối thiểu rộng bằng control và không vượt viewport; nhãn bị cắt với ellipsis khi quá dài. Không đo toàn bộ server hoặc danh sách virtual. Width khai báo rõ được ưu tiên.
- `animation:false` hoặc bỏ qua: tức thời. Tùy chọn `open`, `close` riêng, false hoặc cấu hình duration 0–1000ms và hiệu ứng fade/zoom/slide. Đóng logic, ARIA và bỏ tương tác ngay; phần nhìn mờ dần. Mở lại hủy animation cũ. Tôn trọng prefers-reduced-motion.
- Scroll bên ngoài và resize đóng popup, vẫn kế thừa theme trong control. Không dùng jQuery. Native appendTo/portal, collision fit/flip, alternate anchor, adjustSize and composed motion are supported; rotated/skewed/clipped target fallback and adaptive native dialogs differ from a standalone proprietary Popup.
- Từ chối option không hợp lệ trước khi gắn DOM; không silently bỏ qua ngoại trừ autoWidth bị vô hiệu ở virtual list.

Adaptive mode là tùy chọn riêng (ADAPTIVE.md), dùng native modal thay popup neo ở màn nhỏ.

Alpha.141: implicit anchored placement checks the complete measured popup height, including 4px anchor gap and 8px viewport margins. On a lower host header a tall dynamic filter opens above if it fits, otherwise uses the roomier side with bounded internal scroll and viewport clamp; explicit per-axis fit/flip and modal adaptive semantics are unchanged. Actual shifted Grid distinct filter desktop 1280×800 and touch 390×844 / 320×740 regression.

### Composed effects (Alpha.162)
All six native calendar and choice widgets accept independent open/close effect lists such as fadeIn zoom:in slideIn:down or fadeOut zoom:out slideOut:up. Directions up/down/left/right; one effect per family, phase-appropriate names only. Duration 0–1000 ms, no arbitrary CSS or effect code. Anchored geometry uses unscaled layout bounds during zoom, stale close animation canceled on reopening; adaptive dismissal remains immediate for focus safety.

### Full widget popup configuration (Alpha.207)

All seven public Popup configuration options are available in each native date/choice widget. `popup.anchor` is a unique connected selector or element, `popup.viewport` is an optional native element client boundary intersected with the window, and `popup.adjustSize:{width:30,height:40}` reserves a trailing margin on corresponding explicit fit axes. `popup.animation:false` or `popup.animation:{open:{effects:"fadeIn zoom:in",duration:200},close:{effects:"fadeOut zoom:out",duration:160}}` uses the original native motion runtime. Do not combine nested and top-level animation. Source/widget focus and selection remain owned; same modal scope and safe detached-anchor fallback enforced. Adaptive sheets keep their own geometry.
