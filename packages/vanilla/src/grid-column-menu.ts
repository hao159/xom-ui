import type {AdaptiveMode} from './dom.js';
/** Refer to exact displayed leaf column titles (field fallback). */
export interface GridColumnMenuGroup {title:string;columns:readonly string[]}
export interface GridColumnMenuVisibilityOptions {sort?:'asc'|'desc'|null;groups?:readonly GridColumnMenuGroup[]|null}
export interface GridColumnMenuMessages {buttonTitle?:string;columns?:string;filter?:string;sortAscending?:string;sortDescending?:string;groupColumn?:string;ungroupColumn?:string;lock?:string;unlock?:string;stick?:string;unstick?:string;moveNext?:string;movePrev?:string;autoSizeColumn?:string;autoSizeAllColumns?:string;clearAllFilters?:string;settings?:string;actions?:string}
export interface GridColumnMenuOptions {sortable?:boolean;filterable?:boolean;columns?:boolean|GridColumnMenuVisibilityOptions;adaptiveMode?:AdaptiveMode;messages?:GridColumnMenuMessages;componentType?:'classic'|'modern'|'tabbed';autoSize?:boolean;clearAllFilters?:boolean}
type MenuLeaf={field:string;title:string;columnMenu?:boolean;menu?:boolean};
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const validText=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0&&v.length<=200;
const messageKeys=['buttonTitle','columns','filter','sortAscending','sortDescending','groupColumn','ungroupColumn','lock','unlock','stick','unstick','moveNext','movePrev','autoSizeColumn','autoSizeAllColumns','clearAllFilters','settings','actions'] as const;
export function normalizeColumnMenu(input:boolean|GridColumnMenuOptions|undefined,leaves:readonly MenuLeaf[],adaptiveMode:AdaptiveMode){
 for(const leaf of leaves)for(const key of ['columnMenu','menu'] as const)if(leaf[key]!==undefined&&typeof leaf[key]!=='boolean')throw Error('Invalid Grid column '+key);
 if(input!==undefined&&typeof input!=='boolean'&&(!plain(input)||Object.keys(input).some(k=>!['sortable','filterable','columns','adaptiveMode','messages','componentType','autoSize','clearAllFilters'].includes(k))))throw Error('Invalid Grid columnMenu options');
 const options=typeof input==='object'?input:{};
 for(const name of ['sortable','filterable','autoSize','clearAllFilters'] as const)if(options[name]!==undefined&&typeof options[name]!=='boolean')throw Error('Invalid Grid columnMenu '+name);
 if(options.adaptiveMode!==undefined&&options.adaptiveMode!=='auto'&&options.adaptiveMode!=='none'&&options.adaptiveMode!=='always')throw Error('Invalid Grid columnMenu adaptiveMode');
 if(options.componentType!==undefined&&(typeof options.componentType!=='string'||!['classic','modern','tabbed'].includes(options.componentType)))throw Error('Invalid Grid columnMenu componentType');
 const componentType=(options.componentType as GridColumnMenuOptions['componentType'])??'classic';
 const messages:GridColumnMenuMessages={};
 if(options.messages!==undefined){if(!plain(options.messages)||Object.keys(options.messages).some(k=>!messageKeys.includes(k as typeof messageKeys[number])))throw Error('Invalid Grid columnMenu messages');for(const key of messageKeys){const value=options.messages[key];if(value!==undefined){if(!validText(value))throw Error('Invalid Grid columnMenu message '+key);messages[key]=value}}}
 const visibility=options.columns;
 if(visibility!==undefined&&typeof visibility!=='boolean'&&(!plain(visibility)||Object.keys(visibility).some(k=>!['sort','groups'].includes(k))))throw Error('Invalid Grid columnMenu columns');
 const list=typeof visibility==='object'?visibility:{};
 if(list.sort!==undefined&&list.sort!==null&&list.sort!=='asc'&&list.sort!=='desc')throw Error('Invalid Grid columnMenu columns sort');
 const groups:Array<{title:string;fields:ReadonlySet<string>}>=[],usedFields=new Set<string>(),usedTitles=new Set<string>();
 if(list.groups!==undefined&&list.groups!==null){
  if(!Array.isArray(list.groups))throw Error('Invalid Grid columnMenu columns groups');
  for(const group of list.groups){
   if(!plain(group)||Object.keys(group).some(k=>!['title','columns'].includes(k))||!validText(group.title)||usedTitles.has(group.title)||!Array.isArray(group.columns)||!group.columns.length)throw Error('Invalid Grid columnMenu group');
   const fields=new Set<string>();
   for(const title of group.columns){
    if(typeof title!=='string'||!title.length)throw Error('Invalid Grid columnMenu group member');
    const matches=leaves.filter(leaf=>leaf.title===title);
    if(matches.length!==1||matches[0].menu===false||usedFields.has(matches[0].field))throw Error('Unknown, excluded, ambiguous or repeated Grid columnMenu group member: '+title);
    fields.add(matches[0].field);usedFields.add(matches[0].field);
   }
   usedTitles.add(group.title);groups.push({title:group.title,fields});
  }
 }
 return {enabled:input!==false,componentType,autoSizeColumn:componentType==='tabbed'?options.autoSize===true:options.autoSize!==false,autoSizeAll:options.autoSize===true,clearAllFilters:options.clearAllFilters===true,sortable:options.sortable!==false,filterable:options.filterable!==false,visibility:visibility!==false,sort:list.sort??null,groups,adaptiveMode:options.adaptiveMode??adaptiveMode,messages};
}
export function columnMenuSections<T extends MenuLeaf>(leaves:readonly T[],config:ReturnType<typeof normalizeColumnMenu>){
 const columns=leaves.filter(leaf=>leaf.menu!==false);
 if(config.sort){const collator=new Intl.Collator('vi-VN',{numeric:true,sensitivity:'base'}),dir=config.sort==='asc'?1:-1;columns.sort((a,b)=>dir*collator.compare(a.title,b.title))}
 const grouped=new Set(config.groups.flatMap(group=>[...group.fields]));
 const sections=config.groups.map(group=>({title:group.title,columns:columns.filter(leaf=>group.fields.has(leaf.field))}));
 const ungrouped=columns.filter(leaf=>!grouped.has(leaf.field));
 return [...sections,...(ungrouped.length?[{title:null,columns:ungrouped}]:[])].filter(section=>section.columns.length>0);
}
