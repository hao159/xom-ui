/** Explicit, bounded presentation-only HTML subset. Existing strings stay literal.
 * This is not the Kendo expression compiler; interpolated values are always text. */
type Segment=string|readonly string[];
type Part={text:readonly Segment[]}|{tag:string;attrs:readonly [string,readonly Segment[]][];children:readonly Part[]};
const tags=new Set('span div p b strong i em small sub sup s u mark code kbd pre br hr h1 h2 h3 h4 h5 h6 ul ol li dl dt dd table thead tbody tr th td'.split(' '));
const attributes=new Set(['class','title','aria-label','aria-hidden']);
const blocked=new Set(['__proto__','prototype','constructor']);
const pathPattern=/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*){0,7}$/;
function segments(value:string):Segment[]{
 const result:Segment[]=[];let at=0;
 const pattern=/#[:=]\s*([^#]+?)\s*#/g;
 for(let match=pattern.exec(value);match;match=pattern.exec(value)){
  const path=match[1].trim();
  if(!pathPattern.test(path)||path.split('.').some(key=>blocked.has(key)))throw new TypeError('Unsupported safe template expression');
  const before=value.slice(at,match.index);if(/#[:=]/.test(before))throw new TypeError('Unclosed safe template expression');
  if(before)result.push(before);result.push(path.split('.'));at=pattern.lastIndex;
 }
 const tail=value.slice(at);if(/#[:=]/.test(tail))throw new TypeError('Unclosed safe template expression');if(tail)result.push(tail);return result
}
function own(value:unknown,key:string):unknown{
 if(value===null||typeof value!=='object'||blocked.has(key))return undefined;
 const d=Object.getOwnPropertyDescriptor(value,key);return d&&'value'in d?d.value:undefined
}
function descend(value:unknown,path:readonly string[]):unknown{for(const key of path)value=own(value,key);return value}
function textValue(value:unknown):string{
 return typeof value==='string'?value.slice(0,4096):typeof value==='number'&&Number.isFinite(value)||typeof value==='boolean'?String(value):''
}
function interpolate(parts:readonly Segment[],data:unknown,context:unknown):string{
 return parts.map(part=>{
  if(typeof part==='string')return part;
  const [first,...rest]=part;let value:unknown;
  if(first==='data'||first==='item')value=descend(data,rest);
  else if(first==='context')value=descend(context,rest);
  else if(first==='record')value=descend(own(context,'record')??own(context,'model')??own(data,'model'),rest);
  else if(first==='group'&&rest.length===0&&(typeof data==='string'||typeof data==='number'||data===null))value=data;
  else if(first==='value'&&rest.length===0&&(typeof data==='string'||typeof data==='number'||typeof data==='boolean'))value=data;
  else {value=descend(data,part);if(value===undefined)value=descend(own(context,'record')??own(context,'model')??own(data,'model'),part)}
  return textValue(value)
 }).join('').slice(0,16384)
}
/**
 * Compile a static presentation template to a reusable DOM factory. Only
 * whitelisted structural HTML, class/title/aria-label/aria-hidden and own
 * scalar paths are accepted. Both #: field # and #= field # emit escaped text.
 * No links, assets, script, styles, expressions, form controls or external IO.
 */
export function safeHtmlTemplate(markup:string):(data?:unknown,context?:unknown)=>DocumentFragment{return compileSafeHtml(markup,true)}
/** Internal safe reparse of already rendered presentation; never interpret data as placeholders. */
export function safeHtmlLiteralTemplate(markup:string):()=>DocumentFragment{return compileSafeHtml(markup,false)}
function compileSafeHtml(markup:string,interpolateFields:boolean):(data?:unknown,context?:unknown)=>DocumentFragment{
 if(typeof markup!=='string'||markup.length>16384)throw new RangeError('Invalid safe template markup');
 if(typeof document==='undefined')throw new Error('Safe HTML template requires a document');
 const template=document.createElement('template');template.innerHTML=markup;
 let count=0;
 const parse=(node:Node,depth:number):Part=>{
  if(++count>256||depth>16)throw new RangeError('Safe template too complex');
  if(node.nodeType===Node.TEXT_NODE)return {text:interpolateFields?segments(node.textContent??''):[node.textContent??'']};
  if(!(node instanceof Element)||node.namespaceURI!=='http://www.w3.org/1999/xhtml'||!tags.has(node.localName))throw new TypeError('Unsupported safe template element');
  const attrs:[string,readonly Segment[]][]=[];
  for(const attr of node.attributes){
   if(!attributes.has(attr.name))throw new TypeError('Unsupported safe template attribute');
   if(attr.name==='class'&&!/^[\w\s:-]{0,256}$/.test(attr.value)||attr.name==='aria-hidden'&&!['true','false'].includes(attr.value))throw new TypeError('Invalid safe template attribute value');
   attrs.push([attr.name,interpolateFields?segments(attr.value):[attr.value]])
  }
  return {tag:node.localName,attrs,children:Array.from(node.childNodes).map(child=>parse(child,depth+1))}
 };
 const ast=Array.from(template.content.childNodes).map(node=>parse(node,0));
 return (data?:unknown,context?:unknown)=>{
  const render=(part:Part):Node=>{
   if('text'in part)return document.createTextNode(interpolate(part.text,data,context));
   const node=document.createElement(part.tag);
   for(const [name,value] of part.attrs)node.setAttribute(name,interpolate(value,data,context));
   for(const child of part.children)node.append(render(child));return node
  };
  const fragment=document.createDocumentFragment();for(const part of ast)fragment.append(render(part));return fragment
 }
}
