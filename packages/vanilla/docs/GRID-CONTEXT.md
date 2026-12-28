# Grid context menu

Native context menu is opt-in, independently implemented. Right-click a data cell/row or column header; keyboard users focus a row/header/cell and press Shift+F10 or Menu. On touch, an application can use a regular button and `openContextMenu(element)`; no interception of normal touch scrolling or long-press.

```ts
const grid = createGrid('#orders', {
  dataSource: orders, columns: ['id','customer','amount'],
  selectable: 'multiple', editable: true,
  contextMenu: {
    head: ['sortAsc','sortDesc','separator','columnMenu','autoFit'],
    body: ['select','edit','destroy','highlight','clearHighlight',
      {name:'details',text:'Chi tiết nhanh',action: c => console.log(c.id)}],
    open: c => { if (c.area === 'body' && c.id === 0) c.preventDefault(); },
    select: c => { if (c.name === 'destroy') c.preventDefault(); }
  }
});
grid.openContextMenu(grid.items()[0]); // optional viewport {x,y}
grid.closeContextMenu();
```

- `contextMenu:true` enables default head/body actions; an explicit list configures the area, false disables it. Built-ins: separator, sortAsc/sortDesc/clearSort, columnMenu, autoFit, create/edit/destroy, select/copySelection, highlight/clearHighlight, exportCSV. Default menu omits unavailable actions; explicit lists show disabled when unavailable. Incompatible areas omit unsupported commands. Built-ins call existing Grid methods, not a separate mutation path. Delete still requires confirmation, remote edit/create/delete require configured transport or batch, copy requires cell selection and clipboard; CSV remains bounded.
- Custom items `{name,text,action,disabled?}` support synchronous or asynchronous actions with a detached row, stable typed id, field, area and actual target element. Text is literal, no HTML evaluation. Immutable option copy, duplicate/invalid commands rejected. Do not use stale DOM after an asynchronous action; resolve stable IDs again.
- `open`, `select`, `close` are synchronous cancellable callbacks (false or preventDefault). `activate`/`deactivate` are notifications. Selection or close veto prevents action. Forced close on scroll, resize, render, query, source switch or destroy cannot be vetoed; this avoids stale row actions. Focus restores on Escape or action when the anchor exists; outside click does not steal focus. Arrow Up/Down, Home/End, Escape, Enter and Tab work; disabled items skipped.
- Menu fits viewport and retains native browser menu outside owned record/header or inside editors, links, nested grids. A context target never silently changes selection before the explicit command. Mobile explicit trigger is supported; native long press is not intercepted.
- Partial Kendo compatibility: native head/body context and lifecycle, not proprietary Grid command framework, group header-chip menus, nested context submenus, optional XLSX/PDF toolbar command integration, checkbox selection or all default predefined commands. Use custom items to call optional report adapters.
- Demo: `npm run demo` → `/demo/grid-context.html`. Static Pages preview uses in-browser mock provider only.
