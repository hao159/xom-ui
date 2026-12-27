/** Original lightweight empty-state illustrations; no remote images or vendor templates. */
const kinds=['empty','no-results','no-permission','error','loading','idle','unavailable'];
const illustrations={
  box:'<ellipse cx="56" cy="42" rx="43" ry="35" class="halo"/><path d="M22 72h67M86 22l3-5m-3 5 6 1M22 23v7m-3-3h6" class="detail"/><path d="M30 44 47 29h31l13 15-12 23H42Z" class="paper"/><path d="m30 44 16 0 6 9h15l6-9h18M42 67l-2-14M79 67l2-14" class="line"/><path d="M49 22h22v19H49z" class="tile"/><path d="M54 28h12m-12 6h8" class="line"/>',
  search:'<ellipse cx="56" cy="42" rx="43" ry="35" class="halo"/><path d="M24 74h63M22 24h6m-3-3v6m66-4h5m-2.5-2.5v5" class="detail"/><rect x="28" y="18" width="48" height="53" rx="7" class="paper"/><path d="M36 31h29M36 40h19M36 49h14M36 58h13" class="line"/><circle cx="74" cy="53" r="15" class="tile"/><circle cx="74" cy="53" r="9" class="line"/><path d="m85 64 10 10" class="heavy"/><path d="M71 50l6 6m0-6-6 6" class="line"/>',
  shield:'<ellipse cx="56" cy="41" rx="43" ry="35" class="halo"/><path d="M24 73h65M24 25h7m-3.5-3.5v7M87 20l6 0m-3-3v6" class="detail"/><path d="M55 16 81 25v19c0 13-10 21-26 30-16-9-26-17-26-30V25Z" class="paper"/><path d="M45 40v-5a10 10 0 0 1 20 0v5" class="heavy"/><rect x="41" y="39" width="28" height="20" rx="5" class="tile"/><path d="M55 48v4" class="heavy"/>',
  alert:'<ellipse cx="56" cy="41" rx="43" ry="35" class="halo"/><path d="M24 74h64M22 25h7m-3.5-3.5v7M88 18h6m-3-3v6" class="detail"/><rect x="29" y="21" width="48" height="49" rx="8" class="paper"/><path d="M29 34h48M37 27h3m5 0h3M38 44h23M38 52h16" class="line"/><circle cx="78" cy="56" r="15" class="tile"/><path d="M78 48v9" class="heavy"/><circle cx="78" cy="64" r="1.8" class="dot"/>',
  clock:'<ellipse cx="56" cy="41" rx="43" ry="35" class="halo"/><path d="M26 74h62M22 24h7m-3.5-3.5v7M88 20h6m-3-3v6" class="detail"/><rect x="34" y="19" width="50" height="53" rx="8" class="paper"/><path d="M44 32h28m-28 9h28m-28 9h15" class="detail"/><circle cx="44" cy="59" r="19" class="tile"/><g class="spin"><path d="M44 45a14 14 0 1 1-14 14" class="heavy"/><circle cx="44" cy="45" r="2" class="dot"/></g><circle cx="44" cy="59" r="2" class="dot"/>',
  document:'<ellipse cx="56" cy="42" rx="43" ry="35" class="halo"/><path d="M24 74h63M22 23h6m-3-3v6m64 2 5-4" class="detail"/><path d="M36 18h29l12 12v42H36Z" class="paper"/><path d="M65 18v12h12M45 40h24m-24 10h20m-20 9h13" class="line"/><circle cx="76" cy="62" r="14" class="tile"/><path d="M71 62h10" class="heavy"/>'
};
const preset={empty:'box','no-results':'search','no-permission':'shield',error:'alert',loading:'clock',idle:'document',unavailable:'document'};
const strings={
 en:{empty:['No records','There are no records to display right now.'],'no-results':['No results found','Try a different search or adjust your filters.'],'no-permission':['Access restricted','You do not have permission to view this data.'],error:['Unable to load data','Please check your connection or try again.'],loading:['Loading…','Preparing the latest data.'],idle:['Waiting for data','Start a search or load the data when you are ready.'],unavailable:['Data unavailable','This portion of the result is not available. Try refreshing the data.']},
 vi:{empty:['Không có dữ liệu','Chưa có bản ghi nào để hiển thị.'],'no-results':['Không tìm thấy kết quả','Thử tìm kiếm khác hoặc điều chỉnh bộ lọc.'],'no-permission':['Không có quyền truy cập','Bạn chưa được cấp quyền xem dữ liệu này.'],error:['Không tải được dữ liệu','Kiểm tra kết nối hoặc thử lại.'],loading:['Đang tải…','Đang chuẩn bị dữ liệu mới nhất.'],idle:['Đang chờ dữ liệu','Bắt đầu tìm kiếm hoặc tải dữ liệu khi sẵn sàng.'],unavailable:['Dữ liệu chưa sẵn sàng','Phần dữ liệu này chưa có. Thử làm mới dữ liệu.']}
};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const text=(v,max=1000)=>typeof v==='string'?v.slice(0,max):undefined;
const localeOf=(value,doc)=>String(value??doc?.defaultView?.kendo?.culture?.()?.name??doc?.documentElement?.lang??'en').toLowerCase().startsWith('vi')?'vi':'en';
export function hasActiveFilter(filter){
  if(Array.isArray(filter))return filter.some(hasActiveFilter);
  if(!filter||typeof filter!=='object')return false;
  if(Array.isArray(filter.filters))return filter.filters.some(hasActiveFilter);
  return typeof filter.field==='string'||typeof filter.field==='function';
}
export function errorEmptyKind(e){const status=Number(e?.xhr?.status??e?.statusCode??e?.status);return status===401||status===403?'no-permission':'error'}
export function emptyStateOptions(options={},doc){
  const o=obj(options),kind=kinds.includes(o.kind)?o.kind:'empty',labels=strings[localeOf(o.locale,doc)][kind];
  return {...o,kind,title:text(o.title,160)??labels[0],description:o.description===false?'':text(o.description)??labels[1],icon:o.icon===false?false:Object.prototype.hasOwnProperty.call(illustrations,o.icon)?o.icon:preset[kind]};
}
export function createEmptyState(options={},doc=globalThis.document){
  if(!doc?.createElement)throw new Error('Xóm UI empty-state requires a document.');
  const o=emptyStateOptions(options,doc),node=doc.createElement('div');
  node.className='xom-empty-state'+(o.compact?' xom-empty-state-compact':'');
  node.dataset.xomEmptyKind=o.kind;
  if(o.announce!==false){node.setAttribute('role',o.kind==='error'||o.kind==='no-permission'?'alert':'status');node.setAttribute('aria-atomic','true')}
  if(o.kind==='loading')node.setAttribute('aria-busy','true');
  if(o.icon!==false){
    const picture=doc.createElement('div');picture.className='xom-empty-illustration';
    // Only literal, original SVG data selected from a fixed allow-list. All
    // application/server-supplied text below goes through textContent.
    picture.innerHTML='<svg viewBox="0 0 112 84" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+illustrations[o.icon]+'</svg>';
    node.append(picture);
  }
  const title=doc.createElement('div');title.className='xom-empty-title';title.textContent=o.title;node.append(title);
  if(o.description){const description=doc.createElement('p');description.className='xom-empty-description';description.textContent=o.description;node.append(description)}
  if(typeof o.action?.onClick==='function'&&text(o.action.label,100)){
    const button=doc.createElement('button');button.type='button';button.className='xom-empty-action';button.textContent=text(o.action.label,100);
    button.addEventListener('click',event=>{event.stopPropagation();o.action.onClick({event,kind:o.kind,element:node})});node.append(button);
  }
  return node;
}
export function renderEmptyState(target,options={}){
  const node=typeof target==='string'?globalThis.document?.querySelector(target):target?.jquery?target[0]:target;
  if(!node?.ownerDocument||typeof node.replaceChildren!=='function')throw new TypeError('A valid empty-state target is required.');
  const card=createEmptyState(options,node.ownerDocument);node.replaceChildren(card);return card;
}
/** Safe function template for public widget slots. Return markup lazily rather
 * than a template string: Core must not compile any user-supplied # characters.
 * Interactive actions require the DOM renderer. */
export function emptyStateTemplate(options={},doc){
  return data=>createEmptyState({...options,action:undefined},doc??data?.instance?.element?.[0]?.ownerDocument??globalThis.document).outerHTML;
}
export function installEmptyState($){
  if(!$.fn.xomEmptyState)$.fn.xomEmptyState=function(options={}){
    return this.each(function(){renderEmptyState(this,options)});
  };
}

// Core picker integration uses public noDataTemplate + DataSource lifecycle events.
// One tracker per DataSource; no vendor widget methods/prototypes are replaced.
// The tracker has no widget/DOM/card references (only the document and a short
// token); it updates already-mounted authored template markup within that doc.
const sourceTrackers=new WeakMap();let sequence=0;
const readSource=ds=>!!(ds?.options?.transport?.read||ds?.isRemoteTransport?.());
function trackerFor(ds,doc=globalThis.document){
  if(!ds||typeof ds.bind!=='function')return null;
  let tracker=sourceTrackers.get(ds);
  if(tracker){if(doc)tracker.doc=doc;return tracker}
  tracker={id:'xom-picker-'+(++sequence),doc,source:ds,pending:false,resolved:!readSource(ds)||Number(ds.total?.())>0,error:null};
  sourceTrackers.set(ds,tracker);
  ds.bind('requestStart',e=>{if(e.type==='read'&&!e.isDefaultPrevented?.())markStart(tracker)});
  ds.bind('change',()=>{tracker.pending=false;tracker.resolved=true;tracker.error=null;refreshPickerCards(tracker)});
  ds.bind('error',e=>{tracker.pending=false;tracker.error=errorEmptyKind(e);refreshPickerCards(tracker)});
  return tracker;
}
function markStart(tracker){if(tracker){tracker.pending=true;tracker.error=null;refreshPickerCards(tracker)}}
function pickerKind(tracker,ds){
  if(tracker?.error)return tracker.error;
  if(tracker?.pending)return 'loading';
  if(tracker&&!tracker.resolved)return 'idle';
  if(readSource(ds)&&Number(ds.total?.())>0&&!(ds.view?.()?.length))return 'unavailable';
  return hasActiveFilter(ds?.filter?.())?'no-results':'empty';
}
function pickerPresentation(options={}){
  const safe=(o)=>{o=obj(o);const result={};
    if(text(o.title,160)!==undefined)result.title=text(o.title,160);
    if(o.description===false)result.description=false;else if(text(o.description)!==undefined)result.description=text(o.description);
    if(o.icon===false||Object.prototype.hasOwnProperty.call(illustrations,o.icon))result.icon=o.icon;
    if(text(o.locale,16)!==undefined)result.locale=text(o.locale,16);
    return result;
  };
  const base=safe(options),states={};
  for(const kind of kinds)if(obj(options.states)[kind])states[kind]=safe(options.states[kind]);
  return {...base,states};
}
function pickerStateCard(tracker,doc,presentation,kind){
  const base=kind==='empty'||kind==='no-results'?presentation:{locale:presentation.locale};
  return createEmptyState({...base,...presentation.states?.[kind],kind,compact:true,announce:false,action:undefined},doc);
}
function refreshPickerCards(tracker){
  const doc=tracker.doc;if(!doc?.querySelectorAll)return;
  for(const node of doc.querySelectorAll('[data-xom-picker-tracker="'+tracker.id+'"]')){
    let p={};try{p=JSON.parse(node.dataset.xomPickerPresentation??'{}')}catch{}
    node.replaceChildren(pickerStateCard(tracker,doc,p,pickerKind(tracker,tracker.source)));
  }
}
/**
 * Pass the returned configuration to any of the four native Kendo list
 * widgets. Existing custom callback/string/false noDataTemplate is preserved.
 * The public template is noninteractive; it never opens/closes a popup, changes
 * a selection or filter, forces a retry, or performs a network request.
 */
export function withPickerEmptyState(options={},presentation){
  const input=obj(options),{emptyState,...config}=input;
  const requested=presentation??emptyState??true;
  if(requested===false||config.noDataTemplate!==undefined&&config.noDataTemplate!==true)return config;
  const p=pickerPresentation(obj(requested));
  if(p.title===undefined&&text(config.messages?.noData,160)!==undefined)p.title=text(config.messages.noData,160);
  const source=config.dataSource;
  if(source?.bind&&source?.view)trackerFor(source);
  else if(source&&typeof source==='object'&&!Array.isArray(source)&&source.transport?.read){
    // Track the first actual read even before the widget's first dataBound.
    // Preserve existing app callback context and cancellation.
    const start=source.requestStart;
    config.dataSource={...source,requestStart:function(e){
      if(typeof start==='function')start.call(this,e);
      if(e.type==='read'&&!e.isDefaultPrevented?.())markStart(trackerFor(e.sender??this));
    }};
  }
  config.noDataTemplate=function(data){
    const widget=data?.instance,ds=widget?.dataSource,doc=widget?.element?.[0]?.ownerDocument??globalThis.document,tracker=trackerFor(ds,doc);
    const marker=doc.createElement('div');marker.className='xom-picker-empty';
    if(tracker){marker.dataset.xomPickerTracker=tracker.id;marker.dataset.xomPickerPresentation=JSON.stringify(p)}
    marker.append(pickerStateCard(tracker,doc,p,pickerKind(tracker,ds)));return marker.outerHTML;
  };
  return config;
}
