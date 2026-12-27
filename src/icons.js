/**
 * Hảo UI's original SVG icon set. Every vector is authored on a 24 × 24
 * optical grid; no icon font, external asset, URL or user-supplied markup.
 */
const NS = 'http://www.w3.org/2000/svg';
const path = d => ['path', { d }];
const circle = (cx, cy, r, filled = false) => ['circle', { cx, cy, r, ...(filled ? {fill:'currentColor',stroke:'none'} : {}) }];
const rect = (x, y, width, height, rx = 2) => ['rect', { x, y, width, height, rx }];
const documentOutline = path('M13.5 3.5H6.8A2.3 2.3 0 0 0 4.5 5.8v12.4a2.3 2.3 0 0 0 2.3 2.3h10.4a2.3 2.3 0 0 0 2.3-2.3V9.5Z M13.5 3.5v6h6');
const definitions = Object.freeze({
  'chevron-left': [path('m14.5 5.8-6.2 6.2 6.2 6.2')],
  'chevron-right': [path('m9.5 5.8 6.2 6.2-6.2 6.2')],
  'chevron-up': [path('m5.8 14.5 6.2-6.2 6.2 6.2')],
  'chevron-down': [path('m5.8 9.5 6.2 6.2 6.2-6.2')],
  'chevrons-up-down': [path('m8.5 9 3.5-3.5L15.5 9 M8.5 15l3.5 3.5 3.5-3.5')],
  'first-page': [path('M5.3 5.3v13.4 M16.5 5.8l-6.2 6.2 6.2 6.2')],
  'last-page': [path('M18.7 5.3v13.4 M7.5 5.8l6.2 6.2-6.2 6.2')],
  'arrow-left': [path('M19.5 12h-15 M10.4 5.9 4.3 12l6.1 6.1')],
  'arrow-right': [path('M4.5 12h15 M13.6 5.9l6.1 6.1-6.1 6.1')],
  'arrow-up': [path('M12 19.5v-15 M5.9 10.4 12 4.3l6.1 6.1')],
  'arrow-down': [path('M12 4.5v15 M5.9 13.6l6.1 6.1 6.1-6.1')],
  'sort-asc': [path('M6 20V4 M2.8 7.5 6 4.3l3.2 3.2 M12 6h9 M12 12h6.5 M12 18h4')],
  'sort-desc': [path('M6 4v16 M2.8 16.5 6 19.7l3.2-3.2 M12 6h4 M12 12h6.5 M12 18h9')],
  'sort-clear': [path('M6 19.5V5.5 M3 8.5l3-3 3 3 M13 5l7 7 M20 5l-7 7 M12 17h7')],
  'search': [circle(10.6,10.6,6.7),path('m15.6 15.6 4.7 4.7')],
  'filter': [path('M3.5 4.5h17v2.2l-6.4 6.4v5.9l-4.2 1.5v-7.4L3.5 6.7Z')],
  'filter-clear': [path('M8.1 4.5h12.4v2.2l-5.8 5.8 M13.7 17.4v1.5l-3.8 1.5v-7.4L3.5 6.7v-.4 M3 3l18 18')],
  'more-vertical': [circle(12,5,1.35,true),circle(12,12,1.35,true),circle(12,19,1.35,true)],
  'more-horizontal': [circle(5,12,1.35,true),circle(12,12,1.35,true),circle(19,12,1.35,true)],
  'columns': [rect(3.5,4.5,17,15,2),path('M9.2 4.8v14.4 M14.8 4.8v14.4')],
  'group': [rect(3.4,3.6,7.1,6.2,1.5),rect(13.5,14.2,7.1,6.2,1.5),path('M7 9.8v7.5h6.5 M14 7h6.4')],
  'lock': [rect(5,10.1,14,10.4,2),path('M8.4 10V7a3.6 3.6 0 0 1 7.2 0v3 M12 14.4v2.1')],
  'unlock': [rect(5,10.1,14,10.4,2),path('M8.4 10V7a3.6 3.6 0 0 1 6.9-1.4 M12 14.4v2.1')],
  'plus': [path('M12 4.8v14.4 M4.8 12h14.4')],
  'minus': [path('M5 12h14')],
  'check': [path('m4.8 12.4 4.5 4.5 10-10')],
  'x': [path('m5.9 5.9 12.2 12.2 M18.1 5.9 5.9 18.1')],
  'x-circle': [circle(12,12,8.6),path('m8.5 8.5 7 7 M15.5 8.5l-7 7')],
  'square': [rect(3.5,3.5,17,17,2.6)],
  'check-square': [rect(3.5,3.5,17,17,2.6),path('m7.7 12.1 2.8 2.8 5.8-5.8')],
  'minus-square': [rect(3.5,3.5,17,17,2.6),path('M7.6 12h8.8')],
  'edit': [path('m13.9 5.9 4.2 4.2 M4.2 19.8l1-4.8L15.6 4.6a1.8 1.8 0 0 1 2.5 0l1.3 1.3a1.8 1.8 0 0 1 0 2.5L9 18.8Z M13.4 20h6.2')],
  'trash': [path('M4 6.4h16 M9 6.4V4h6v2.4 M6 6.5l1 12.8c.1.7.7 1.2 1.4 1.2h7.2c.7 0 1.3-.5 1.4-1.2L18 6.5 M10 10v6.8 M14 10v6.8')],
  'save': [path('M5.8 3.5h11l3.7 3.7v11.2a2.1 2.1 0 0 1-2.1 2.1H5.6a2.1 2.1 0 0 1-2.1-2.1V5.6a2.1 2.1 0 0 1 2.3-2.1Z M7.6 3.8v5h8.1V3.8 M7.5 20.2v-6.8h9v6.8')],
  'refresh': [path('M19.4 10.3a7.7 7.7 0 0 0-13.3-3.1l-1.8 2 M4.2 4.2v5h5 M4.6 13.7a7.7 7.7 0 0 0 13.3 3.1l1.8-2 M19.8 19.8v-5h-5')],
  'undo': [path('M8.8 5 3.7 10l5.1 5 M4 10h10.5a5.3 5.3 0 0 1 0 10')],
  'download': [path('M12 3.5v11.8 M7 10.7l5 5 5-5 M4 15.8v3a1.7 1.7 0 0 0 1.7 1.7h12.6a1.7 1.7 0 0 0 1.7-1.7v-3')],
  'file-excel': [documentOutline,path('M7.7 12.2h7.2v5.8H7.7Z M11.3 12.4v5.4 M8 15.1h6.6')],
  'file-pdf': [documentOutline,path('M8 18v-5.8h2.3a1.65 1.65 0 1 1 0 3.3H8 M14 12.2h1.1a2.9 2.9 0 0 1 0 5.8H14Z')],
  'file-csv': [documentOutline,path('M10.8 12.4H9.2a2.8 2.8 0 0 0 0 5.6h1.6 M14 12.3h2.7 M14 15.2h2.7 M14 18h2.7')],
  'calendar': [rect(3.5,5.5,17,15,2),path('M7.7 3.5v4 M16.3 3.5v4 M3.8 10h16.4 M7.7 13.7h2.1 M14.2 13.7h2.1 M7.7 17.1h2.1')],
  'clock': [circle(12,12,8.6),path('M12 6.8v5.4l3.7 2.2')],
  'alert-circle': [circle(12,12,8.6),path('M12 7.7v5.2'),circle(12,16.2,.9,true)],
  'info': [circle(12,12,8.6),circle(12,7.8,.9,true),path('M12 11.3v4.9')],
  'warning': [path('M11 4.3 3.4 17.1a1.8 1.8 0 0 0 1.6 2.7h14a1.8 1.8 0 0 0 1.6-2.7L13 4.3a1.2 1.2 0 0 0-2 0Z M12 9v4.7'),circle(12,16.8,.85,true)],
  'loader': [path('M20 12a8 8 0 1 1-8-8')],
  'sun': [circle(12,12,4.2),path('M12 2.7v2 M12 19.3v2 M2.7 12h2 M19.3 12h2 M5.4 5.4l1.5 1.5 M17.1 17.1l1.5 1.5 M5.4 18.6l1.5-1.5 M17.1 6.9l1.5-1.5')],
  'moon': [path('M20 15a8.6 8.6 0 0 1-11-11 8.7 8.7 0 1 0 11 11Z')],
  'monitor': [rect(3.2,4.4,17.6,12,2),path('M12 16.6v3.3 M7.5 20h9')],
  'copy': [rect(8,7.5,12.5,13,2),path('M16 7.3V5.5a2 2 0 0 0-2-2H5.5a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h2.1')],
  'external-link': [path('M13.5 3.9h6.6v6.6 M20.1 3.9l-9.5 9.5 M10 4.8H5.5a2 2 0 0 0-2 2v11.7a2 2 0 0 0 2 2h11.7a2 2 0 0 0 2-2V14')],
  'settings': [path('M4 7h16 M4 17h16 M9 4v6 M15 14v6')],
});
const STROKE = Object.freeze({'fill':'none','stroke':'currentColor','stroke-width':1.85,'stroke-linecap':'round','stroke-linejoin':'round'});
const DIRECTIONAL = new Set(['chevron-left','chevron-right','first-page','last-page','arrow-left','arrow-right']);
export const iconNames = Object.freeze(Object.keys(definitions));
export const hasIcon = name => typeof name === 'string' && Object.prototype.hasOwnProperty.call(definitions,name);

function assignAttributes(node, attrs) {
  for (const [k,v] of Object.entries(attrs)) node.setAttribute(k,String(v));
}
function classTokens(value) {
  if (typeof value !== 'string') return [];
  return value.split(/\s+/).filter(s=>/^[\w:-]+$/.test(s)).slice(0,32);
}
/**
 * Safe SVG DOM factory. Only predefined geometry is accepted, and optional
 * accessible labels are plain attributes rather than parsed markup.
 */
export function createIcon(name, options = {}) {
  if(!hasIcon(name))throw new RangeError('Unknown Hảo UI icon: '+String(name));
  const doc=options.document??globalThis.document;
  if(!doc||typeof doc.createElementNS!=='function')throw new Error('Hảo UI icons require a browser document.');
  const size=options.size??24;
  if(typeof size!=='number'||!Number.isFinite(size)||size<8||size>512)throw new RangeError('Icon size must be between 8 and 512 pixels.');
  const svg=doc.createElementNS(NS,'svg');
  const css=['hao-icon',...classTokens(options.className)].join(' ');
  assignAttributes(svg,{viewBox:'0 0 24 24',width:size,height:size,focusable:'false',class:css,'data-hao-icon':name,...STROKE});
  if(options.directional===true&&DIRECTIONAL.has(name))svg.setAttribute('data-hao-directional','true');
  if(typeof options.label==='string'&&options.label.trim()){
    svg.setAttribute('role','img');svg.setAttribute('aria-label',options.label);
  }else svg.setAttribute('aria-hidden','true');
  for(const [tag,attrs] of definitions[name]){
    const n=doc.createElementNS(NS,tag);assignAttributes(n,attrs);svg.append(n);
  }
  return svg;
}
/** Internal button decoration; preserves real button/control labels and any existing CSS classes. */
export function decorateIconButton(button,spec) {
  const opts=typeof spec==='string'?{name:spec}:spec;
  if(!opts||!hasIcon(opts.name))return button;
  const icon=createIcon(opts.name,{document:button.ownerDocument,size:opts.size??16,directional:opts.directional});
  if(opts.only){
    const label=button.getAttribute('aria-label')||button.textContent.trim()||opts.name;
    button.setAttribute('aria-label',label);
    if(!button.hasAttribute('title'))button.title=label;
    button.replaceChildren(icon);
    button.classList.add('hao-grid-icon-only');
  }else{
    if(opts.trailing)button.append(icon);else button.prepend(icon);
    button.classList.add('hao-grid-has-icon');
  }
  return button;
}

/**
 * Core controls keep their native widget DOM, icon classes, ARIA, and event
 * targets. The bundled CSS projects our fixed geometry onto those existing
 * decorative icon spans, rather than mutating a shared Core registry.
 * This is opt-in for applications bringing their own Core instance.
 */
export function registerCoreIcons(doc, enabled = true) {
  if(!doc?.documentElement)return false;
  if(enabled)doc.documentElement.setAttribute('data-hao-core-icons','true');
  else doc.documentElement.removeAttribute('data-hao-core-icons');
  return true;
}

// Build-time only: the masks are literal original SVG geometry, encoded as
// local data URLs, and never use input supplied by a consumer.
export function buildCoreIconsCSS() {
  const selectors = {
    'calendar':'.k-datepicker,.k-datetimepicker',
    'clock':'.k-datetimepicker,.k-timepicker',
    'chevron-down':'.k-dropdownlist,.k-combobox,.k-multiselect,.k-calendar-container',
    'chevron-up':'.k-calendar-container',
    'chevron-left':'.k-calendar-container',
    'chevron-right':'.k-calendar-container',
    'search':'.k-list-container',
    'x':'.k-autocomplete,.k-combobox,.k-dropdownlist,.k-multiselect,.k-list-container',
    'x-circle':'.k-autocomplete,.k-combobox,.k-dropdownlist,.k-multiselect,.k-list-container',
  };
  const rules=[],forced=[];
  for(const [name,scopes] of Object.entries(selectors)){
    const content=definitions[name].map(([tag,attrs])=>'<'+tag+' '+Object.entries({...STROKE,...attrs}).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('');
    const mask=encodeURIComponent('<svg xmlns="'+NS+'" viewBox="0 0 24 24" color="black">'+content+'</svg>');
    const target='html[data-hao-core-icons="true"] :where('+scopes+') .k-svg-icon.k-svg-i-'+name;
    rules.push(target+'{--hao-core-icon-mask:url("data:image/svg+xml,'+mask+'");position:relative;}');
    rules.push(target+'>svg{opacity:0;}');
    forced.push(target+'>svg{opacity:1;}',target+'::after{display:none;}');
    rules.push(target+'::after{content:"";display:block;position:absolute;inset:0;pointer-events:none;background:currentColor;mask:var(--hao-core-icon-mask) center / contain no-repeat;}');
  }
  return '/* Scoped original Core icon artwork. Native Core element and event structure is unchanged. */\n@supports (mask-image:linear-gradient(#fff,#fff)){\n'+rules.join('\n')+'\n@media(forced-colors:active){\n'+forced.join('\n')+'\n}\n}\n';
}
