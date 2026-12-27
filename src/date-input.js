// Strict manual text entry for the bundled, open-source Core date widgets.
// This layer relies on public widget methods and Core date parsing/formatting;
// it does not edit or replace widget constructors or their vendor source.
const installations = new WeakMap();
let sequence = 0;

// A permissive *partial* grammar for numeric formats: incomplete segments
// and deletion are allowed while editing, but punctuation must stay in order.
// Textual/complex culture formats use the same exact commit check below.
const numericWidths = {d:2, dd:2, M:2, MM:2, y:4, yy:2, yyy:4, yyyy:4, H:2, HH:2, h:2, hh:2, m:2, mm:2, s:2, ss:2, f:1, ff:2, fff:3};
const escapeRegex = s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function numericDatePrefix(format,culture) {
  if(typeof format!=='string'||!format) return null;
  const parts=[];
  for(let i=0;i<format.length;) {
    const token=format[i];
    if(/[A-Za-z]/.test(token)) {
      let j=i+1;while(format[j]===token)j++;
      const name=format.slice(i,j);
      if(!numericWidths[name]) return null;
      parts.push(`[0-9]{0,${numericWidths[name]}}`);i=j;
    } else {
      // Escapes, quoted literals, localized text and timezone formats are
      // delegated to Core's exact parser at commit rather than guessed.
      if(token==="'"||token==='"'||token==='\\'||token==='%') return null;
      const literal=token==='/'?(culture?.calendars?.standard?.['/']||'/'):token===':'?(culture?.calendars?.standard?.[':']||':'):token;
      if(literal!==token) return null; // Core culture separators may be literal vs expanded
      parts.push(escapeRegex(literal));i++;
    }
  }
  return new RegExp('^(?:'+parts.map((_,i)=>parts.slice(0,i+1).join('')).join('|')+'|)$');
}

function formatOf(widget) {return widget.options.format;}
function messageFor(widget,kendo,prefix) {
  const culture=kendo.getCulture(widget.options.culture);
  const vi=/^vi(?:-|$)/i.test(culture?.name||'');
  return prefix==='date' ? (vi?`Ngày/giờ không hợp lệ. Định dạng: ${formatOf(widget)}`:`Invalid date/time. Expected format: ${formatOf(widget)}`) :
    (vi?`Nhập đúng định dạng: ${formatOf(widget)}`:`Enter the format: ${formatOf(widget)}`);
}
export function exactManualDate(widget,kendo,text) {
  if(text==='')return {valid:true,value:null};
  const options=widget.options,format=formatOf(widget);
  const date=kendo.parseExactDate(text,format,options.culture);
  if(!(date instanceof Date)||!Number.isFinite(date.getTime())||
      kendo.toString(date,format,options.culture)!==text) return {valid:false};
  if(options.min instanceof Date&&date<options.min||options.max instanceof Date&&date>options.max||
      typeof options.disableDates==='function'&&options.disableDates(date)) return {valid:false};
  return {valid:true,value:date};
}

export function installStrictDateInput(jq,kendo,enabled=true) {
  const doc=window.document;
  const already=installations.get(doc);
  if(already){already.enabled=enabled;return;}
  if(!enabled)return;
  if(typeof kendo.parseExactDate!=='function')return;
  const installation={enabled:true}, states=new WeakMap();
  installations.set(doc,installation);
  function widgetFor(input) {
    if(!installation.enabled||!input?.matches?.('input.k-input-inner')) return null;
    const w=jq(input).data('kendoDatePicker')||jq(input).data('kendoDateTimePicker');
    // Explicit Core dateInput remains its own segmented editor. Plain text
    // strict entry is default; opt out with strictInput:false.
    return w&&w.element?.[0]===input&&w.options.strictInput!==false&&!w.options.dateInput ? w:null;
  }
  function clear(state) {
    if(!state.invalid&&!state.notice)return;
    const {input,widget}=state;
    if(state.invalid){
      if(input.validationMessage===state.message) input.setCustomValidity(state.previousValidity||'');
      if(input.getAttribute('aria-invalid')==='true'){
        if(state.previousAria===null) input.removeAttribute('aria-invalid');else input.setAttribute('aria-invalid',state.previousAria);
      }
      if(!state.previousWrapperInvalid)widget.wrapper.removeClass('k-invalid');
    }
    if(state.notice){
      const ids=(input.getAttribute('aria-describedby')||'').split(/\s+/).filter(x=>x&&x!==state.notice.id);
      if(ids.length)input.setAttribute('aria-describedby',ids.join(' '));else input.removeAttribute('aria-describedby');
      state.notice.remove();state.notice=null;
    }
    state.invalid=false;state.message='';
  }
  function report(state,message,invalid=false) {
    clear(state);
    const {input,widget}=state;
    const node=doc.createElement('span');
    node.id='xom-date-error-'+(++sequence);
    node.className='xom-date-input-error';
    node.setAttribute('role','status');
    node.textContent=message;
    widget.wrapper[0].insertAdjacentElement('afterend',node);
    state.notice=node;
    const ids=(input.getAttribute('aria-describedby')||'').split(/\s+/).filter(Boolean);
    input.setAttribute('aria-describedby',[...ids,node.id].join(' '));
    state.invalid=invalid;
    state.message=message;
    if(invalid){
      state.previousAria=input.getAttribute('aria-invalid');
      state.previousWrapperInvalid=widget.wrapper.hasClass('k-invalid');
      state.previousValidity=input.validity.customError?input.validationMessage:'';
      input.setCustomValidity(message);
      input.setAttribute('aria-invalid','true');
      widget.wrapper.addClass('k-invalid');
    }
  }
  function prepare(input,widget) {
    let state=states.get(input);
    if(state?.widget===widget)return state;
    if(state)clear(state);
    state={input,widget,accepted:input.value,invalid:false,notice:null};
    states.set(input,state);
    // Clear only errors owned by this layer after programmatic correction,
    // calendar selection (widget change), options/readonly changes or destroy.
    for(const method of ['value','setOptions','enable','readonly','destroy']){
      const original=widget[method];if(typeof original!=='function')continue;
      widget[method]=function(...args){
        if(method==='value'&&(!args.length||args[0]===undefined))return original.apply(this,args);
        clear(state);
        const result=original.apply(this,args);
        state.accepted=input.value;
        if(method==='destroy')states.delete(input);
        return result;
      };
    }
    widget.bind('change',()=>{clear(state);state.accepted=input.value;});
    return state;
  }
  function stateFor(e) {
    const input=e.target,widget=widgetFor(input);
    return widget&&!input.disabled&&!input.readOnly?prepare(input,widget):null;
  }
  function prefix(state,value) {
    const regex=numericDatePrefix(formatOf(state.widget),kendo.getCulture(state.widget.options.culture));
    return !regex||regex.test(value);
  }
  function commit(state) {
    const {input,widget}=state;
    const text=input.value;
    const canonical=kendo.toString(widget.value(),formatOf(widget),widget.options.culture)||'';
    // An invalid edit is visibly rejected, with a native validity error until
    // correction; preserving the last valid value avoids a silent model write.
    if(state.invalid&&text===canonical)return false;
    if(exactManualDate(widget,kendo,text).valid){clear(state);state.accepted=text;return true;}
    widget.value(widget.value());
    state.accepted=input.value;
    report(state,messageFor(widget,kendo,'date'),true);
    return false;
  }
  doc.addEventListener('focusin',e=>{const s=stateFor(e);if(s)s.accepted=s.input.value;},true);
  doc.addEventListener('beforeinput',e=>{
    const state=stateFor(e);if(!state||e.isComposing||e.inputType?.startsWith('delete'))return;
    const data=e.data??e.dataTransfer?.getData('text/plain');
    if(!e.inputType?.startsWith('insert')||typeof data!=='string')return;
    const {input,widget}=state;
    const candidate=input.value.slice(0,input.selectionStart??0)+data+input.value.slice(input.selectionEnd??input.value.length);
    if(!prefix(state,candidate)){
      e.preventDefault();report(state,messageFor(widget,kendo,'format'),state.invalid);
    }
  },true);
  doc.addEventListener('input',e=>{
    const state=stateFor(e);if(!state||e.isComposing)return;
    if(!e.inputType?.startsWith('delete')&&!prefix(state,state.input.value)){
      state.input.value=state.accepted;
      report(state,messageFor(state.widget,kendo,'format'),state.invalid);
      // Keep an invalid string from leaking into other input listeners.
      e.stopImmediatePropagation();return;
    }
    clear(state);state.accepted=state.input.value;
  },true);
  doc.addEventListener('compositionend',e=>{
    const state=stateFor(e);if(!state)return;
    if(!prefix(state,state.input.value)){
      state.input.value=state.accepted;report(state,messageFor(state.widget,kendo,'format'),state.invalid);
    } else {clear(state);state.accepted=state.input.value;}
  },true);
  doc.addEventListener('keydown',e=>{
    if(e.key!=='Enter'||e.isComposing)return;
    const state=stateFor(e);if(!state||state.input.getAttribute('aria-expanded')==='true')return;
    if(!commit(state)){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  doc.addEventListener('change',e=>{
    const state=stateFor(e);if(!state)return;
    if(!commit(state)){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  doc.addEventListener('focusout',e=>{const state=stateFor(e);if(state)commit(state);},true);
}
