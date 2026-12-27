// Original row-filter debounce. Each field owns a draft and one timer.
// A rendering pass never leaves a timer attached to an obsolete input.
const object=v=>v&&typeof v==='object'?v:{};
const noValue=new Set(['isnull','isnotnull','isempty','isnotempty']);
function delayFor(grid,col){
  const local=object(col.filterable).cell, global=object(grid.options.filterable);
  const delay=local?.debounce??global.rowDebounce??300;
  return delay===false?false:Number.isFinite(Number(delay))?Math.max(0,Math.min(5000,Number(delay))):300;
}
export class RowFilterDebounce {
  constructor(grid){this.grid=grid;this.pending=new Map();this.composing=null;}
  info(input){
    const g=this.grid;
    if(!input?.matches?.('input[data-filter-row]')||!g.theadNode.contains(input)||input.disabled||input.readOnly||g._filterControls?.has(input))return null;
    const col=g._column(input.dataset.filterRow),type=col?.field&&g._fieldType(col.field);
    if(!col?.field||!['string','number'].includes(type)||object(col.filterable).cell?.template)return null;
    const delay=delayFor(g,col);
    return delay===false?null:{field:col.field,key:col._key,delay,type};
  }
  pendingFor(input){const i=this.info(input);return !!i&&this.pending.has(i.field);}
  busyComposition(){return !!this.composing?.isConnected;}
  compositionStart(input){
    const info=this.info(input);if(!info)return false;
    this.cancelField(info.field);this.composing=input;return true;
  }
  compositionEnd(input){
    if(this.composing!==input)return false;
    this.composing=null;this.schedule(input);return true;
  }
  cancelField(field){
    const p=this.pending.get(field);if(!p)return;
    if(p.timer!=null)this.grid.win.clearTimeout(p.timer);this.pending.delete(field);
  }
  cancelAll(){
    for(const field of this.pending.keys())this.cancelField(field);
    this.composing=null;
  }
  cancelInput(input){const field=this.grid._column(input?.dataset?.filterRow)?.field;if(field)this.cancelField(field);}
  schedule(input){
    const info=this.info(input);if(this.rendering||!info||this.composing===input)return false;
    this.cancelField(info.field);
    // Native number fields use badInput for partial signs/exponents; do not
    // interpret that temporary empty .value as an intentional filter clear.
    if(input.validity?.badInput)return true;
    const operator=input.closest('.xom-grid-filter-row-input')?.querySelector('[data-filter-operator]');
    if(noValue.has(operator?.value))return true;
    const draft={...info,input,value:input.value,deadline:Date.now()+info.delay,timer:null};
    this.pending.set(info.field,draft);this.arm(draft);return true;
  }
  arm(draft){
    const g=this.grid;
    draft.timer=g.win.setTimeout(()=>{
      if(this.pending.get(draft.field)!==draft)return;
      this.pending.delete(draft.field);draft.timer=null;
      if(g._destroyed||this.composing===draft.input||!this.info(draft.input)||draft.input.value!==draft.value||draft.input.validity?.badInput)return;
      g._applyRowFilter(draft.input);
    },Math.max(0,draft.deadline-Date.now()));
  }
  pauseRender(){
    this.rendering=true;
    for(const draft of this.pending.values()){
      if(draft.timer!=null)this.grid.win.clearTimeout(draft.timer);
      draft.timer=null;draft.input=null;
    }
  }
  resumeRender(){
    this.rendering=false;
    const inputs=Array.from(this.grid.theadNode.querySelectorAll('input[data-filter-row]'));
    for(const [field,draft] of this.pending){
      const input=inputs.find(n=>n.dataset.filterRow===draft.key);
      const info=this.info(input);
      if(!info||info.field!==field){this.cancelField(field);continue}
      draft.input=input;input.value=draft.value;this.arm(draft);
    }
  }
}
