import type {Grid} from './grid.js';

const nativeNames=['create','save','cancel','search','refresh','clearFilters','csv','columns','sort','group','filter','columnChooser','edit','destroy','update','canceledit','excel','pdf','paste','aiAssistant','smartBox','selectAll'] as const;
export type GridToolbarCommand=typeof nativeNames[number];
/** Built-ins are rendered and enabled by Grid; labels never alter their operation. */
export interface GridToolbarCommandItem {type?:'button';name:GridToolbarCommand;text?:string;title?:string}
/** Reusable structural contract for component-owned toolbar actions. */
export interface ToolbarActionEvent<TSender> {readonly sender:TSender;readonly name:string;readonly signal:AbortSignal}
export interface ToolbarActionItem<TSender> {type?:'button';name:string;text?:string;title?:string;disabled?:boolean;action:(this:TSender,event:ToolbarActionEvent<TSender>)=>void|Promise<void>}
export type GridToolbarActionEvent<T extends object>=ToolbarActionEvent<Grid<T>>;
export type GridToolbarActionItem<T extends object>=ToolbarActionItem<Grid<T>>;
export interface GridToolbarSeparator {type:'separator'|'spacer'}
export type GridToolbarItem<T extends object>=GridToolbarCommand|GridToolbarCommandItem|GridToolbarActionItem<T>|GridToolbarSeparator;
export interface GridToolbarOptions<T extends object> {items:readonly GridToolbarItem<T>[];/** Show inactive selected-record tools disabled instead of hidden. */showInactiveTools?:boolean}
export type NormalizedToolbarItem<T extends object>={kind:'command';name:GridToolbarCommand;text?:string;title?:string}|{kind:'action';name:string;text:string;title?:string;disabled:boolean;action:GridToolbarActionItem<T>['action']}|{kind:'separator'|'spacer'};
function record(value:unknown):value is Record<string,unknown>{
 return !!value&&typeof value==='object'&&(Object.getPrototypeOf(value)===Object.prototype||Object.getPrototypeOf(value)===null)&&Object.values(Object.getOwnPropertyDescriptors(value)).every(d=>'value' in d);
}
function text(value:unknown):value is string{return typeof value==='string'&&value.trim().length>0&&value.length<=200}
const reserved=new Set(['constructor','prototype','__proto__','separator','spacer','excel','pdf','smartBox','aiAssistant','filter','sort','group','selectAll','paste','searchPanel']);
export function normalizeToolbar<T extends object>(input:boolean|readonly GridToolbarItem<T>[]|GridToolbarOptions<T>|undefined):readonly NormalizedToolbarItem<T>[]|undefined{
 if(input===undefined||typeof input==='boolean')return undefined;
 let values:readonly unknown[];
 if(Array.isArray(input))values=input;
 else{if(!record(input)||Object.keys(input).some(k=>!['items','showInactiveTools'].includes(k))||!Object.hasOwn(input,'items')||!Array.isArray(input.items)||input.showInactiveTools!==undefined&&typeof input.showInactiveTools!=='boolean')throw Error('Invalid Grid toolbar options');values=input.items}
 if(values.length>64)throw Error('Too many Grid toolbar items');
 const descriptors=Object.getOwnPropertyDescriptors(values);if(Object.keys(descriptors).some(k=>k!=='length'&&(!/^(0|[1-9][0-9]*)$/.test(k)||!('value' in descriptors[k]))))throw Error('Invalid Grid toolbar item array');
 const items:NormalizedToolbarItem<T>[]=[],names=new Set<string>();
 for(const raw of values){
  let item:Readonly<Record<string,unknown>>;
  if(typeof raw==='string'){if(!nativeNames.includes(raw as GridToolbarCommand))throw Error('Unsupported Grid toolbar command: '+raw);item={name:raw}}
  else{if(!record(raw))throw Error('Invalid Grid toolbar item');item=raw}
  if(item.type==='separator'||item.type==='spacer'){
   if(Object.keys(item).some(k=>k!=='type'))throw Error('Invalid Grid toolbar separator/spacer');
   items.push({kind:item.type});continue
  }
  if(item.type!==undefined&&item.type!=='button')throw Error('Unsupported Grid toolbar item type');
  if(typeof item.name!=='string'||! /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(item.name)||names.has(item.name))throw Error('Invalid or duplicate Grid toolbar item name');
  names.add(item.name);const name=item.name;
  if(item.text!==undefined&&!text(item.text)||item.title!==undefined&&!text(item.title))throw Error('Invalid Grid toolbar label');
  if(nativeNames.includes(name as GridToolbarCommand)){
   if(Object.keys(item).some(k=>!['type','name','text','title'].includes(k)))throw Error('Invalid built-in Grid toolbar command options');
   items.push({kind:'command',name:name as GridToolbarCommand,text:item.text as string|undefined,title:item.title as string|undefined})
  }else{
   if(reserved.has(name)||typeof item.action!=='function'||item.disabled!==undefined&&typeof item.disabled!=='boolean'||Object.keys(item).some(k=>!['type','name','text','title','disabled','action'].includes(k)))throw Error('Unsupported Grid toolbar command or custom action: '+name);
   items.push({kind:'action',name,text:item.text as string|undefined??name,title:item.title as string|undefined,disabled:item.disabled===true,action:item.action as GridToolbarActionItem<T>['action']})
  }
 }
 return items;
}
