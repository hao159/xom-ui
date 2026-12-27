/*
 * Original spreadsheet-style resizing for Hao Grid.
 * Sizing is deliberately separate from DataSource and virtual range accounting.
 */
const config = value => value && typeof value === 'object' ? value : {};
const own = (o, key) => Object.prototype.hasOwnProperty.call(o, key);
const px = value => {
  if (typeof value === 'number') return Number.isFinite(value) && value > 0 ? value : null;
  return typeof value === 'string' && /^\d+(?:\.\d+)?(?:px)?$/.test(value.trim()) ? px(Number(value.trim().replace(/px$/, ''))) : null;
};
const bound = (value, min, max, fallback) => Math.min(max, Math.max(min, px(value) ?? fallback));
const clamp = (value, min, max) => Math.round(Math.min(max, Math.max(min, value)));
const number = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const sameSize = (a, b) => Math.abs(a - b) < .5;
const styleNum = (style, prop) => Number.parseFloat(style[prop]) || 0;
const stableId = id => typeof id === 'string' || typeof id === 'number' && Number.isFinite(id);
const idKey = id => 'id:' + typeof id + ':' + String(id);
const ROW_SIZE_CAP = 10000; // bound retained UI metadata across many server pages
const HANDLE_SELECTOR = '[data-resize],[data-row-resize]';

function createHandle(doc, attrs) {
  const handle = doc.createElement('span');
  for (const [key, value] of Object.entries(attrs)) if (value !== undefined) handle.setAttribute(key, String(value));
  return handle;
}

function setValueAttrs(handle, limits, value) {
  handle.setAttribute('aria-valuemin', String(limits.min));
  handle.setAttribute('aria-valuemax', String(limits.max));
  handle.setAttribute('aria-valuenow', String(Math.round(value)));
  handle.setAttribute('aria-valuetext', Math.round(value) + ' px');
}

/** Natural inline width of already-present content, without cloning templates or creating widgets. */
function naturalWidth(node, win, canvas, root = false) {
  if (node.nodeType !== 1 || node.hasAttribute('hidden') || node.matches(HANDLE_SELECTOR)) return 0;
  const c = win.getComputedStyle(node);
  if (c.display === 'none' || c.position === 'absolute' || c.position === 'fixed') return 0;
  const margin = root ? 0 : styleNum(c, 'marginLeft') + styleNum(c, 'marginRight');
  if (/^(IMG|SVG|INPUT|SELECT|TEXTAREA|CANVAS|VIDEO|IFRAME|OBJECT|EMBED)$/.test(node.tagName.toUpperCase())) {
    // Respect the current visible size of replaced controls/drawings. Never load a second resource.
    return node.getBoundingClientRect().width + margin;
  }
  const textWidth = value => {
    let text = value.replace(/[\t\r\n ]+/g, ' ');
    if (c.textTransform === 'uppercase') text = text.toUpperCase();
    if (c.textTransform === 'lowercase') text = text.toLowerCase();
    if (canvas) canvas.font = c.font || [c.fontStyle, c.fontWeight, c.fontSize, c.fontFamily].join(' ');
    const width = canvas ? canvas.measureText(text).width : text.length * (styleNum(c, 'fontSize') || 14) * .58;
    return Math.max(0, width + Array.from(text).length * styleNum(c, 'letterSpacing') + (text.match(/ /g)?.length || 0) * styleNum(c, 'wordSpacing'));
  };
  const flex = c.display.includes('flex');
  const grid = c.display.includes('grid');
  const vertical = flex && c.flexDirection.startsWith('column');
  let max = 0, line = 0, count = 0;
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      if (!child.nodeValue?.trim() && (flex || grid)) continue;
      line += textWidth(child.nodeValue ?? ''); count++; continue;
    }
    if (child.nodeType !== 1 || child.matches(HANDLE_SELECTOR)) continue;
    if (child.tagName === 'BR') { max = Math.max(max, line); line = 0; count = 0; continue; }
    const cs = win.getComputedStyle(child);
    if (cs.display === 'none' || cs.position === 'absolute' || cs.position === 'fixed') continue;
    const w = naturalWidth(child, win, canvas);
    if (vertical || grid || !flex && ['block', 'flex', 'grid', 'table', 'list-item'].includes(cs.display)) {
      max = Math.max(max, line, w);line = 0;count = 0;
    } else {
      if (flex && count) line += styleNum(c, 'columnGap');
      line += w;count++;
    }
  }
  const extras = styleNum(c, 'paddingLeft') + styleNum(c, 'paddingRight') + styleNum(c, 'borderLeftWidth') + styleNum(c, 'borderRightWidth');
  // Width expressed by a template in pixels is meaningful. The table cell's
  // assigned width and flex-grown width, however, are not intrinsic content.
  const inline = root ? 0 : px(node.style.width) ?? 0;
  return Math.max(Math.max(max, line) + extras, inline, styleNum(c, 'minWidth')) + margin;
}

export class GridSizer {
  constructor(grid, state) {
    this.grid = grid;
    this.fixed = false;
    this.detailWidth = 44;
    this.rows = new Map();
    this.fallbackKeys = new WeakMap();
    this.localSequence = 0;
    this.restoreColumns(state);
    this.restoreRows(state);
  }
  get d() { return this.grid.doc; }
  get win() { return this.grid.win; }
  columnHandles() {
    const r = this.grid.options.resizable;
    return r === true || config(r).columns === true;
  }
  rowHandles() {
    const g = this.grid, virtual = config(g.options.scrollable).virtual;
    // Row-specific sizes must never affect an index-to-pixel range mapping.
    return config(g.options.resizable).rows === true && !g._remoteVirtual && (!virtual || virtual === 'columns');
  }
  columnLimits(c) {
    const min = bound(c.minResizableWidth, 24, 10000, 48);
    return { min, max: bound(c.maxResizableWidth, min, 10000, Math.max(min, 2000)) };
  }
  rowLimits() {
    const r = config(this.grid.options.resizable);
    const min = bound(r.minRowHeight, 24, 1000, 28);
    return { min, max: bound(r.maxRowHeight, min, 2000, Math.max(min, 1000)) };
  }
  header(c) {
    return Array.from(this.grid.theadNode.querySelectorAll('th[data-col-key]')).find(n => n.dataset.colKey === c._key);
  }
  columnWidth(c) {
    const actual = this.header(c)?.getBoundingClientRect().width;
    return actual > 0 ? actual : px(c.width) ?? 120;
  }
  makeColumnHandle(c) {
    const limits = this.columnLimits(c);
    const handle = createHandle(this.d, {
      class: 'hao-grid-resize', 'data-resize': c._key, role: 'separator',
      'aria-orientation': 'vertical', tabindex: 0,
      'aria-label': 'Resize ' + (c.title ?? c.field ?? 'column'),
      title: 'Drag to resize; double-click or Enter to fit',
    });
    setValueAttrs(handle, limits, px(c.width) ?? 120);
    return handle;
  }
  applyColumnLayout(cols, details) {
    const table = this.grid.tableNode, colgroup = this.grid.colgroup;
    if (this.fixed) {
      let total = details ? this.detailWidth : 0;
      if (details && colgroup.firstElementChild) colgroup.firstElementChild.style.width = this.detailWidth + 'px';
      for (const c of cols) {
        const w = px(c.width) ?? 120;
        total += w;
        const col = Array.from(colgroup.children).find(n => n.dataset.colKey === c._key);
        if (col) col.style.width = w + 'px';
      }
      table.style.width = total + 'px';
      table.style.minWidth = total + 'px';
    } else {
      table.style.removeProperty('width');
      table.style.minWidth = Math.max(120, cols.reduce((sum, c) => sum + (px(c.width) ?? 120), details ? 44 : 0)) + 'px';
    }
    this.updateColumnHandles();
  }
  updateColumnHandles() {
    const g = this.grid;
    if (!g.theadNode) return;
    for (const h of g.theadNode.querySelectorAll('[data-resize]')) {
      const c = g._column(h.dataset.resize);
      if (c) setValueAttrs(h, this.columnLimits(c), this.columnWidth(c));
    }
  }
  geometry() {
    const g = this.grid, cols = g._visible();
    const detail = g.theadNode.querySelector('.hao-grid-detail-col');
    return {
      cols, // store measured widths rather than configured widths; native tables can distribute extra room.
      widths: new Map(cols.map(c => [c, this.columnWidth(c)])),
      detail: detail ? detail.getBoundingClientRect().width || 44 : 0,
      tags: Array.from(g.colgroup.children).map(n => [n, n.style.width]),
      width: g.tableNode.style.width, minWidth: g.tableNode.style.minWidth,
    };
  }
  drawWidths(snapshot, widths) {
    const g = this.grid;
    let total = snapshot.detail;
    for (const [tag] of snapshot.tags) {
      const c = snapshot.cols.find(c => c._key === tag.dataset.colKey);
      if (c) {
        const w = widths.get(c);
        tag.style.width = w + 'px'; total += w;
      } else if (snapshot.detail) tag.style.width = snapshot.detail + 'px';
    }
    g.tableNode.style.width = total + 'px';
    g.tableNode.style.minWidth = total + 'px';
    g._applySticky();
  }
  rollbackWidths(snapshot) {
    const g = this.grid;
    for (const [tag, w] of snapshot.tags) tag.style.width = w;
    g.tableNode.style.width = snapshot.width;
    g.tableNode.style.minWidth = snapshot.minWidth;
    g._applySticky();this.updateColumnHandles();
  }
  commitWidths(changes, snapshot = this.geometry()) {
    const g = this.grid;
    if (g._destroyed || g._edit || !changes.length) return false;
    const widths = new Map(snapshot.widths);
    let changed = false;
    for (const [c, requested] of changes) {
      if (!widths.has(c) || g._column(c) !== c || number(requested) === null) continue;
      const { min, max } = this.columnLimits(c), value = clamp(requested, min, max), oldWidth = snapshot.widths.get(c);
      if (sameSize(value, oldWidth) && this.fixed) continue;
      if (g._emit('columnResize', { column: c, oldWidth, newWidth: value })) continue;
      // An event may have destroyed/reconfigured the table.
      if (g._destroyed || snapshot.tags.some(([n]) => n.parentElement !== g.colgroup)) return false;
      widths.set(c, value);changed = true;
    }
    if (!changed) return false;
    this.fixed = true;
    if (snapshot.detail) this.detailWidth = snapshot.detail;
    for (const [c,w] of widths) c.width = w;
    this.drawWidths(snapshot, widths);
    this.updateColumnHandles();
    return true;
  }
  resizeColumn(ref,width) {
    const g = this.grid, c = g._column(ref);
    if (!c || c.hidden || g._edit || number(width) === null) return false;
    this.cancel();
    return this.commitWidths([[c,width]]);
  }
  autoFitColumns(refs) {
    const g = this.grid;
    if (g._edit || g._destroyed) return false;
    this.cancel();
    const cols = refs === undefined || refs === null ? g._visible() : Array.from(new Set(refs.map(r => g._column(r)).filter(c => c && !c.hidden)));
    if (!cols.length) return false;
    const cvs = this.d.createElement('canvas').getContext('2d'), sample = bound(config(g.options.resizable).autoFitSampleRows,1,5000,1000);
    const byCol = new Map(cols.map(c => [c._key, { c, width: 0, samples: 0 }]));
    for (const cell of g.tableNode.querySelectorAll('th[data-col-key],td[data-col-key]')) {
      const info = byCol.get(cell.dataset.colKey);
      if (!info || cell.closest('table') !== g.tableNode || cell.closest('.hao-grid-filter-row')) continue;
      const isRow = !!cell.closest('tr[data-row-key]');
      if (isRow && info.samples++ >= sample) continue;
      info.width = Math.max(info.width, naturalWidth(cell, this.win, cvs, true));
    }
    const sizes = Array.from(byCol.values()).map(({c,width}) => [c, Math.ceil(width || this.columnWidth(c))]);
    return this.commitWidths(sizes);
  }
  rowKey(model) {
    const g = this.grid;
    const idField = g.dataSource?.reader?.model?.idField || g.dataSource?.options?.schema?.model?.id;
    let id;
    if (typeof idField === 'string' && idField) {
      id = typeof model?.get === 'function' ? model.get(idField) : model?.[idField];
      if (stableId(id) && !(typeof model?.isNew === 'function' && model.isNew())) return { key:idKey(id), id };
    }
    if (model?.uid !== undefined) return { key:'uid:' + model.uid };
    if (model && typeof model === 'object') {
      if (!this.fallbackKeys.has(model)) this.fallbackKeys.set(model, 'local:' + (++this.localSequence));
      return { key: this.fallbackKeys.get(model) };
    }
    return null;
  }
  rowData(row) {
    return this.rowKey(this.grid.dataItem(row));
  }
  rowNode(ref) {
    const g = this.grid;
    let node;
    if (typeof ref === 'number' && Number.isInteger(ref)) node = g.items()[ref];
    else if (typeof ref === 'string') {
      try { node = g.tbodyNode.querySelector(ref); } catch { return null; }
    } else node = ref?.jquery ? ref[0] : ref;
    const row = node?.closest?.('tr[data-row-key]');
    return row && row.parentElement === g.tbodyNode && row.classList.contains('hao-grid-data-row') ? row : null;
  }
  rowNodes(refs) {
    if (refs == null) return Array.from(this.grid.items()).filter(row => this.rowNode(row) === row);
    const list = typeof refs === 'string' || typeof refs === 'number' || refs.nodeType ? [refs] : refs?.jquery ? refs.toArray() : Array.from(refs ?? []);
    return Array.from(new Set(list.map(r => this.rowNode(r)).filter(Boolean)));
  }
  rowHeight(row) { return row.getBoundingClientRect().height || 36; }
  selectedRows(row) {
    const g = this.grid;
    if (!g._selectionMode().cell && row.classList.contains('hao-grid-selected-row')) return this.rowNodes().filter(n => n.classList.contains('hao-grid-selected-row'));
    return [row];
  }
  decorateRow(row, model) {
    if (!this.rowHandles()) return;
    const key = this.rowKey(model), record = key && this.rows.get(key.key);
    const limits = this.rowLimits();
    for (const [i,cell] of Array.from(row.cells).entries()) {
      const wrap = this.d.createElement('div');wrap.className = 'hao-grid-row-content';
      wrap.append(...Array.from(cell.childNodes));cell.append(wrap);
      cell.classList.add('hao-grid-row-resize-cell');
      const h = createHandle(this.d, {
        class: 'hao-grid-row-resize', 'data-row-resize': '', role: i === 0 ? 'separator' : undefined,
        'aria-orientation': i === 0 ? 'horizontal' : undefined, tabindex: i === 0 ? 0 : -1,
        'aria-hidden': i === 0 ? undefined : 'true',
        'aria-label': i === 0 ? 'Resize row ' + row.getAttribute('aria-rowindex') : undefined,
        title: 'Drag to resize; double-click or Enter to fit',
      });
      if (!i) setValueAttrs(h, limits, record?.height ?? 36);
      cell.append(h);
    }
    if (record) this.drawRow(row,clamp(record.height,limits.min,limits.max));
    this.queueRowHandles();
  }
  queueRowHandles() {
    if (!this.rowHandles() || this.grid._destroyed || this.rowFrame != null) return;
    this.rowFrame = this.win.requestAnimationFrame(() => {
      this.rowFrame = null;
      if (!this.grid._destroyed) this.updateRowHandles();
    });
  }
  updateRowHandles(rows = this.rowNodes()) {
    const limits = this.rowLimits();
    for (const row of rows) {
      const handle = row.querySelector('[data-row-resize][role="separator"]');
      if (handle) setValueAttrs(handle, limits, this.rowHeight(row));
    }
  }
  drawRow(row, height) {
    if (height == null) {
      row.classList.remove('hao-grid-row-sized');row.style.removeProperty('--hao-grid-row-size');
    } else {
      row.classList.add('hao-grid-row-sized');row.style.setProperty('--hao-grid-row-size',height+'px');
    }
  }
  snapshotRows(rows) {
    return rows.map(row => ({
      row, key:this.rowData(row), oldHeight:this.rowHeight(row),
      resized:row.classList.contains('hao-grid-row-sized'), style:row.style.getPropertyValue('--hao-grid-row-size'),
    }));
  }
  rollbackRows(snapshot) {
    for (const s of snapshot) {
      s.row.classList.toggle('hao-grid-row-sized',s.resized);
      if (s.style) s.row.style.setProperty('--hao-grid-row-size',s.style);
      else s.row.style.removeProperty('--hao-grid-row-size');
    }
    this.updateRowHandles(snapshot.map(s => s.row));
  }
  retainRow(key,height) {
    if (!key) return;
    this.rows.delete(key.key); // LRU for a user browsing very many server pages
    if (height !== null) this.rows.set(key.key,{ id:key.id,height });
    while (this.rows.size > ROW_SIZE_CAP) this.rows.delete(this.rows.keys().next().value);
  }
  commitRows(row, rows, height, snapshot = this.snapshotRows(rows)) {
    const g = this.grid;
    if (!this.rowHandles() || g._edit || g._destroyed || !rows.length || snapshot.some(s => s.row.parentElement !== g.tbodyNode || !s.key)) return false;
    if (number(height) === null) return false;
    const {min,max} = this.rowLimits(), next=clamp(height,min,max), old=snapshot.find(s=>s.row===row)?.oldHeight ?? snapshot[0].oldHeight;
    if (snapshot.every(s=>sameSize(s.oldHeight,next)&&s.resized)) return false;
    if (g._emit('rowResize',{row:g.$(row),rows:g.$(rows),oldHeight:old,newHeight:next,oldHeights:snapshot.map(s=>s.oldHeight)})) return false;
    if (g._destroyed || g._edit || snapshot.some(s => s.row.parentElement !== g.tbodyNode)) return false;
    for (const s of snapshot) { this.drawRow(s.row,next);this.retainRow(s.key,next); }
    this.updateRowHandles(rows);
    return true;
  }
  resizeRows(refs, height) {
    if (!this.rowHandles() || this.grid._edit || number(height) === null) return false;
    this.cancel();
    const rows = this.rowNodes(refs);
    return rows.length ? this.commitRows(rows[0],rows,height) : false;
  }
  autoFitRows(refs) {
    if (!this.rowHandles() || this.grid._edit) return false;
    this.cancel();
    const rows = this.rowNodes(refs), snapshot = this.snapshotRows(rows);
    // Take the natural height of actual rendered cell contents at current column widths.
    // No template rebuild, extra fetch or editor destruction. Batch layout reads/writes.
    for (const s of snapshot) this.drawRow(s.row,null);
    const heights = rows.map(r=>this.rowHeight(r));
    this.rollbackRows(snapshot);
    let changed = false;
    for (let i=0;i<rows.length;i++) changed = this.commitRows(rows[i],[rows[i]],heights[i],[snapshot[i]]) || changed;
    return changed;
  }
  resetRows(refs) {
    if (!this.rowHandles() || this.grid._edit) return false;
    this.cancel();
    if (refs == null) this.rows.clear();
    const rows = this.rowNodes(refs);
    for (const row of rows) { this.retainRow(this.rowData(row),null);this.drawRow(row,null); }
    this.updateRowHandles(rows);return true;
  }
  restoreColumns(state) {
    this.fixed = state?.columnLayout === 'fixed';
    this.detailWidth = bound(state?.detailColumnWidth,24,2000,44);
  }
  restoreRows(state) {
    this.rows.clear();
    const limits = this.rowLimits();
    if (!Array.isArray(state?.rowHeights)) return;
    for (const entry of state.rowHeights.slice(0,ROW_SIZE_CAP)) {
      if (!entry || !stableId(entry.id) || number(entry.height) === null) continue;
      this.retainRow({key:idKey(entry.id),id:entry.id},clamp(entry.height,limits.min,limits.max));
    }
  }
  replaceSource(state) { this.cancel();this.restoreRows(state); }
  reconfigure(options) {
    this.cancel();
    if (own(options,'columns') || own(config(options.gridState),'columnLayout')) this.restoreColumns(options.gridState);
    if (own(config(options.gridState),'rowHeights') && !own(options,'dataSource')) this.restoreRows(options.gridState);
    if (own(options,'resizable')) {
      const {min,max}=this.rowLimits();
      for(const item of this.rows.values())item.height=clamp(item.height,min,max);
    }
  }
  state() {
    return {
      ...(this.fixed ? { columnLayout:'fixed',detailColumnWidth:this.detailWidth } : {}),
      rowHeights:Array.from(this.rows.values()).filter(v=>stableId(v.id)).map(v=>({id:v.id,height:v.height})),
    };
  }
  handleOf(target) {
    const h = target?.closest?.(HANDLE_SELECTOR);
    return h && h.closest('.hao-grid') === this.grid.node ? h : null;
  }
  isHandle(target) { return !!this.handleOf(target); }
  describe(handle) {
    const g = this.grid;
    if (handle.hasAttribute('data-resize')) {
      const c = g._column(handle.dataset.resize);
      if (this.columnHandles() && c && c.resizable !== false) return {kind:'col',c,limits:this.columnLimits(c),initial:this.columnWidth(c)};
    } else {
      const row = this.rowNode(handle);
      if (this.rowHandles() && row) return {kind:'row',row,limits:this.rowLimits(),initial:this.rowHeight(row)};
    }
    return null;
  }
  fit(desc) {
    if (desc.kind === 'col') return this.autoFitColumns([desc.c]);
    return this.autoFitRows(this.selectedRows(desc.row));
  }
  doubleClick(event) {
    const h = this.handleOf(event.target);
    if (!h) return false;
    event.preventDefault();event.stopPropagation();
    const desc = this.describe(h);
    if (desc && !this.grid._edit) this.fit(desc);
    return true;
  }
  keydown(event) {
    const h = this.handleOf(event.target);
    if (!h) return false;
    const desc = this.describe(h);
    if (!desc || this.grid._edit) return true;
    const horizontal = desc.kind === 'col', rtl = horizontal && this.win.getComputedStyle(this.grid.node).direction === 'rtl';
    let target;
    const step = event.shiftKey ? 40 : event.altKey ? 1 : 8;
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault();event.stopPropagation();this.fit(desc);return true; }
    if (event.key === 'Home') target=desc.limits.min;
    else if (event.key === 'End') target=desc.limits.max;
    else if (horizontal && ['ArrowLeft','ArrowRight'].includes(event.key)) target=desc.initial + ((event.key === 'ArrowRight') !== rtl ? step : -step);
    else if (!horizontal && ['ArrowUp','ArrowDown'].includes(event.key)) target=desc.initial + (event.key === 'ArrowDown' ? step : -step);
    else return true;
    event.preventDefault();event.stopPropagation();
    if (horizontal) this.resizeColumn(desc.c,target);
    else { this.cancel();this.commitRows(desc.row,this.selectedRows(desc.row),target); }
    return true;
  }
  start(event) {
    const g=this.grid, h=this.handleOf(event.target);
    if (!h || g._edit || this.drag || event.isPrimary === false || event.button !== 0) return;
    const desc=this.describe(h);
    if (!desc) return;
    event.preventDefault();event.stopPropagation();
    const isCol=desc.kind==='col', rows=isCol?[]:this.selectedRows(desc.row);
    const snap=isCol?this.geometry():this.snapshotRows(rows);
    if (!isCol && snap.some(s=>!s.key)) return;
    const rtl=isCol&&this.win.getComputedStyle(g.node).direction==='rtl', axis=isCol?'clientX':'clientY', start=event[axis], id=event.pointerId;
    let current=desc.initial, moved=false, frame=null, preview=false, indicator=null, point=null;
    const draggable=isCol?h.parentElement.draggable:false, originalParent=h.parentElement;
    if(isCol) originalParent.draggable=false;
    (isCol?h:desc.row.querySelector('[data-row-resize][role=separator]')??h).focus({preventScroll:true});
    g.node.classList.add('hao-grid-resizing',isCol?'hao-grid-resizing-column':'hao-grid-resizing-row');
    const target = ev => clamp(desc.initial+(ev[axis]-start)*(rtl?-1:1),desc.limits.min,desc.limits.max);
    const paint=()=>{
      frame=null;if(!moved)return;preview=true;
      if(isCol){const map=new Map(snap.widths);map.set(desc.c,current);this.drawWidths(snap,map);}
      else for(const row of rows)this.drawRow(row,current);
      if(!indicator){indicator=createHandle(this.d,{class:'hao-grid-size-indicator','aria-hidden':'true'});g.node.append(indicator);}
      indicator.textContent=current+' px';
      if(point){indicator.style.left=Math.max(6,Math.min(this.win.innerWidth-82,point.x+14))+'px';indicator.style.top=Math.max(6,Math.min(this.win.innerHeight-32,point.y-30))+'px';}
    };
    const move=ev=>{
      if(ev.pointerId!==id)return;
      ev.preventDefault();if(Math.abs(ev[axis]-start)>=3)moved=true;
      current=target(ev);point={x:ev.clientX,y:ev.clientY};
      if(moved&&frame===null)frame=this.win.requestAnimationFrame(paint);
    };
    const cleanup=()=>{
      if(frame!==null)this.win.cancelAnimationFrame(frame);
      frame=null;indicator?.remove();indicator=null;
      this.d.removeEventListener('pointermove',move);this.d.removeEventListener('pointerup',end);this.d.removeEventListener('pointercancel',cancelEvent);
      this.d.removeEventListener('keydown',cancelKey,true);this.win.removeEventListener('blur',cancel);
      h.removeEventListener('lostpointercapture',cancelEvent);this.drag=null;
      if(isCol)originalParent.draggable=draggable;
      g.node.classList.remove('hao-grid-resizing','hao-grid-resizing-column','hao-grid-resizing-row');
      try{if(h.hasPointerCapture(id))h.releasePointerCapture(id)}catch{}
      if(preview){if(isCol)this.rollbackWidths(snap);else this.rollbackRows(snap);}
    };
    const cancel=()=>{cleanup();this.lastTap=null};
    const cancelEvent=ev=>{if(ev.pointerId===id)cancel()};
    const cancelKey=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();cancel()}};
    const end=ev=>{
      if(ev.pointerId!==id)return;
      if(Math.abs(ev[axis]-start)>=3)moved=true;
      current=target(ev);cleanup();
      if(moved){
        this.lastTap=null;
        if(isCol)this.commitWidths([[desc.c,current]],snap);
        else this.commitRows(desc.row,rows,current,snap);
      }else if(event.pointerType==='touch'){
        const t=Date.now(), key=isCol?desc.c._key:this.rowData(desc.row)?.key;
        if(key&&this.lastTap?.key===key&&t-this.lastTap.time<425&&Math.hypot(ev.clientX-this.lastTap.x,ev.clientY-this.lastTap.y)<18){this.lastTap=null;this.fit(desc);}
        else this.lastTap={key,time:t,x:ev.clientX,y:ev.clientY};
      }
    };
    this.drag={kind:desc.kind,cancel};
    this.d.addEventListener('pointermove',move,{passive:false});
    this.d.addEventListener('pointerup',end);this.d.addEventListener('pointercancel',cancelEvent);
    this.d.addEventListener('keydown',cancelKey,true);this.win.addEventListener('blur',cancel);
    h.addEventListener('lostpointercapture',cancelEvent);
    try{h.setPointerCapture(id)}catch{}
  }
  cancel(kind) { if (this.drag && (!kind || this.drag.kind===kind)) this.drag.cancel(); }
  destroy() { this.cancel();if(this.rowFrame!=null)this.win.cancelAnimationFrame(this.rowFrame);this.rows.clear(); }
}
