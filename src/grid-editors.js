// Grid-owned editors use the bundled, open-source Core widgets when available.
// No global registry or source-data writes: drafts commit only after Grid validation.
const plain=o=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
const validDate=v=>v instanceof Date&&Number.isFinite(+v);
const clone=v=>validDate(v)?new Date(+v):v;

export function getEditorWidget(g,input){
  const data=g.$(input).data()??{};
  for(const [key,widget] of Object.entries(data)){
    if(/^kendo(?:DatePicker|DateTimePicker|DropDownList|ComboBox|MultiSelect|NumericTextBox|TimePicker|AutoComplete|MaskedTextBox|Switch)$/i.test(key)&&typeof widget?.value==='function')return widget;
  }
  return null;
}
function dateFormat(g,c){
  const custom=c.editorOptions?.format??c.format;
  const f=typeof custom==='string'?(custom.match(/^\{0:(.+)\}$/)?.[1]??custom):'';
  const cultureName=c.editorOptions?.culture??g.kendo.culture?.()?.name;
  const culture=(typeof g.kendo.getCulture==='function'?g.kendo.getCulture(cultureName):g.kendo.culture?.())??{};
  const patterns=culture.calendars?.standard?.patterns??culture.calendar?.patterns??{};
  const format=patterns[f]??f;
  const literals=format.replace(/'[^']*'|"[^"]*"|\\./g,'');
  const datetime=c.editorOptions?.widget==='datetime'||(c.editorOptions?.widget!=='date'&&/(?:H|h|t|s|f)/.test(literals));
  return {culture:cultureName,format:format||(datetime?(patterns.g??'M/d/yyyy h:mm tt'):(patterns.d??'M/d/yyyy')),datetime};
}
function dateText(value,datetime){
  if(!validDate(value))return '';
  const pad=v=>String(v).padStart(2,'0');
  const str=String(value.getFullYear()).padStart(4,'0')+'-'+pad(value.getMonth()+1)+'-'+pad(value.getDate());
  return datetime?str+'T'+pad(value.getHours())+':'+pad(value.getMinutes())+':'+pad(value.getSeconds()):str;
}
function readNativeDate(raw,datetime=false){
  if(!raw)return null;
  const pattern=datetime?/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)(?::(\d\d))?$/:/^(\d{4})-(\d\d)-(\d\d)$/;
  const m=pattern.exec(raw);
  if(!m)return NaN;
  const year=Number(m[1]),month=Number(m[2]),day=Number(m[3]),hour=Number(m[4]??0),minute=Number(m[5]??0),second=Number(m[6]??0);
  const d=new Date(0);d.setFullYear(year,month-1,day);d.setHours(hour,minute,second,0);
  return d.getFullYear()===year&&d.getMonth()===month-1&&d.getDate()===day&&d.getHours()===hour&&d.getMinutes()===minute&&d.getSeconds()===second?d:NaN;
}
function number(g,value,culture){
  if(value==null||value==='')return null;
  if(typeof value==='number')return Number.isFinite(value)?value:NaN;
  const n=g.kendo.parseFloat?.(String(value),culture)??null;
  return typeof n==='number'&&Number.isFinite(n)?n:NaN;
}
function equal(a,b){return validDate(a)&&validDate(b)?+a===+b:Object.is(a,b)}
function option(d,value,label){const opt=d.createElement('option');opt.value=value;opt.textContent=String(label??value);return opt}
export function createDefaultEditor(g,c,type,value){
  const d=g.doc;
  let kind='text',input=d.createElement('input'),choices,format;
  if(Array.isArray(c.values)){
    kind='choice';input=d.createElement('select');
    // Keep the external option value familiar; typed model values are mapped
    // back from this string at commit time, including false, 0 and Date.
    choices=Array.from(c.values,v=>({text:String(v.text??v.value??''),value:v.value,key:v.value==null?'':String(v.value)}));
    if(!choices.some(v=>equal(v.value,value))&&value!=null&&value!=='')choices.unshift({text:String(value),value,key:String(value)});
    if(!choices.some(x=>x.key===''))input.append(option(d,'',g.msg.all==='Tất cả'?'Chọn…':'Select…'));
    for(const v of choices)input.append(option(d,v.key,v.text));
    input.value=value==null?'':String(value);
  }else if(type==='boolean'){
    kind='boolean';input.type='checkbox';input.checked=!!value;input.className='xom-grid-check';
  }else if(type==='date'){
    kind='date';format=dateFormat(g,c);input.type=format.datetime?'datetime-local':'date';
    if(format.datetime)input.step='1';
    input.value=dateText(value,format.datetime);
  }else if(type==='number'){
    kind='number';input.type='number';input.step=String(c.step??'any');input.value=value==null?'':String(value);
  }else{
    input.type='text';input.value=value==null?'':String(value);
  }
  if(input.tagName==='INPUT'&&kind!=='boolean')input.autocomplete='off';
  if(kind!=='boolean')input.classList.add('xom-grid-input');
  return {input,kind,choices,format,original:clone(value)};
}
export function mountDefaultEditor(g,entry,popup){
  const {input,c,kind,format,original}=entry, $=g.$, node=$(input),opts=plain(c.editorOptions);
  const popupOptions=popup?{popup:{...plain(opts.popup),appendTo:popup}}:{};
  let plugin,config;
  if(kind==='choice'){
    plugin='kendoDropDownList';
    config={filter:'none',animation:false,...opts,...popupOptions,value:input.value};
  }else if(kind==='date'){
    plugin=format.datetime?'kendoDateTimePicker':'kendoDatePicker';
    config={animation:false,...opts,...popupOptions,format:format.format,culture:format.culture,value:validDate(original)?new Date(+original):null};
    if(format.datetime&&config.timeFormat==null)config.timeFormat=format.format.includes('HH')?'HH:mm':'h:mm tt';
  }else if(kind==='number'){
    plugin='kendoNumericTextBox';
    // Avoid implicit rounding to display precision or silently clamping
    // invalid ranges; Grid checks business validation before saving.
    const f=typeof c.format==='string'?(c.format.match(/^\{0:(.+)\}$/)?.[1]??c.format):'0.####################';
    config={format:f,decimals:20,spinners:true,...opts,culture:opts.culture??g.kendo.culture?.()?.name,value:original??null,autoAdjust:false};
    if(Number.isFinite(Number(c.step))&&Number(c.step)>0)config.step=Number(c.step);
    // HTML min/max parsed by Core before init; intentionally skip to retain
    // typed out-of-range values for explicit Grid validation (no clamping).
    for(const name of ['min','max','step'])input.removeAttribute(name);
  }else return;
  if(typeof node[plugin]!=='function'){
    if(kind==='number')for(const name of ['min','max','step'])if(entry.validation?.[name]!=null&&typeof entry.validation[name]!=='function')input.setAttribute(name,String(entry.validation[name]));
    if(kind==='number'&&!input.hasAttribute('step'))input.step=String(c.step??'any');
    return;
  }
  // Core applies its own padding/theme to wrapper and inner input. The
  // original Grid input class is only used for the no-widget fallback.
  input.classList.remove('xom-grid-input');
  if(kind==='date')input.type='text';
  node[plugin](config);
  const widget=getEditorWidget(g,input);entry.defaultWidget=widget;
  if(!widget)throw Error('Grid editor widget initialization failed: '+plugin);
  widget.wrapper?.addClass('xom-grid-editor-widget');
  if(kind==='choice')widget.wrapper?.attr('aria-label',input.getAttribute('aria-label'));
  if(kind==='number'){
    // NumericTextBox has a display input and a named edit input. Both
    // expose the same accessible label; only the displayed one is tabbable.
    widget.wrapper?.find('input').attr('aria-label',input.getAttribute('aria-label'));
    // Record incomplete numeric input before Core normalizes it on blur.
    const remember=()=>{
      const raw=input.value.trim();
      entry.numericInvalid=raw!==''&&Number.isNaN(number(g,raw,config.culture));
    };
    const clear=()=>{entry.numericInvalid=false};
    input.addEventListener('focusout',remember,true);
    input.addEventListener('input',clear,true);
    entry.cleanup=()=>{input.removeEventListener('focusout',remember,true);input.removeEventListener('input',clear,true)};
  }
}
export function readDefaultEditor(g,entry){
  const {input,kind,choices,format,defaultWidget:widget}=entry;
  if(kind==='choice'){
    const key=String((widget?widget.value():input.value)??'');
    const v=choices.find(x=>x.key===key);
    return v?clone(v.value):key===''?null:NaN;
  }
  if(kind==='boolean')return input.checked;
  if(kind==='date'){
    if(!widget)return readNativeDate(input.value,format.datetime);
    if(input.validity?.customError)return NaN;
    const raw=input.value.trim(),value=widget.value();
    if(!raw)return null;
    const expected=validDate(value)?g.kendo.toString(value,widget.options.format,widget.options.culture):'';
    if(raw!==expected){
      // It is possible to invoke saveRow() directly while the text field is
      // focused and Core has not fired change/blur yet. Never save stale data.
      const parser=g.kendo.parseExactDate;
      const parsed=typeof parser==='function'?parser(raw,widget.options.format,widget.options.culture):null;
      if(!validDate(parsed)||g.kendo.toString(parsed,widget.options.format,widget.options.culture)!==raw)return NaN;
      return clone(parsed);
    }
    return clone(value);
  }
  if(kind==='number'){
    if(entry.numericInvalid)return NaN;
    if(widget){
      if(g.doc.activeElement===input)return number(g,input.value,widget.options.culture);
      const v=widget.value();return v==null?null:(Number.isFinite(v)?v:NaN);
    }
    if(input.validity?.badInput)return NaN;
    return input.value===''?null:Number(input.value);
  }
  return input.value;
}
export function editorFocus(entry){
  const w=entry.defaultWidget??entry.widget;
  if(w&&typeof w.focus==='function'){w.focus();return}
  const n=w?.wrapper?.find?.('[tabindex]:not([tabindex="-1"]):visible,input:visible')?.[0]??(w?.wrapper?.attr?.('tabindex')!=null?w.wrapper[0]:null)??entry.input;
  n?.focus?.({preventScroll:true});
}
export function editorPopupOpen(entry){
  const w=entry.defaultWidget??entry.widget;
  return !!(w?.popup?.visible?.()||w?.dateView?.popup?.visible?.()||w?.timeView?.popup?.visible?.()||w?.wrapper?.attr?.('aria-expanded')==='true'||entry.input?.getAttribute('aria-expanded')==='true');
}
export function editorValidationMessage(g,entry,value){
  const v=entry.validation??{};
  if(entry.kind==='number'&&value!=null&&Number.isFinite(value)){
    const min=Number(v.min),max=Number(v.max),step=Number(v.step??entry.c.step);
    if(v.min!=null&&Number.isFinite(min)&&value<min)return g.msg.invalid;
    if(v.max!=null&&Number.isFinite(max)&&value>max)return g.msg.invalid;
    if(Number.isFinite(step)&&step>0){
      const q=(value-(v.min!=null&&Number.isFinite(min)?min:0))/step;
      if(Number.isFinite(q)&&Math.abs(q-Math.round(q))>Math.max(1,Math.abs(q))*1e-12)return g.msg.invalid;
    }
  }
  if(entry.kind==='date'&&validDate(value)){
    const bound=x=>validDate(x)?x:typeof x==='string'?g.kendo.parseDate?.(x):null;
    const min=bound(v.min)??entry.defaultWidget?.min?.(),max=bound(v.max)??entry.defaultWidget?.max?.();
    if(validDate(min)&&+value<+min||validDate(max)&&+value>+max)return g.msg.invalid;
  }
  return '';
}
export function markEditorInvalid(entry,invalid){
  const w=entry.defaultWidget??entry.widget;
  w?.wrapper?.toggleClass('k-invalid',invalid);
  if(w?.wrapper?.attr?.('role'))w.wrapper.attr('aria-invalid',String(invalid));
  w?.wrapper?.find?.('input:visible').attr('aria-invalid',String(invalid));
}
