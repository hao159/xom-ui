/** Shared native choice presentation only: no value, source, event or filtering policy. */
export interface ChoiceMessages {
 /** DropDownList filter-input placeholder, separate from the committed field placeholder. */
 filterInputPlaceholder?:string;
 noData?:string;
 clear?:string;
 /** MultiSelect removal tooltip. Accessible label also identifies the selected item. */
 deleteTag?:string;
 /** MultiSelect arrow tooltip and accessible label. */
 downArrow?:string;
 selectAll?:string;
 /** MultiSelect single-tag count suffix. */
 singleTag?:string;
 /** Native extensions and older aliases remain supported. */
 minLength?:string;
 loading?:string;
 retry?:string;
 open?:string;
 remove?:string;
 pagePrev?:string;
 pageNext?:string;
}
const keys:readonly (keyof ChoiceMessages)[]=['filterInputPlaceholder','noData','clear','deleteTag','downArrow','selectAll','singleTag','minLength','loading','retry','open','remove','pagePrev','pageNext'];
/** Snapshot the plain text configuration without invoking getter properties. */
export function snapshotChoiceMessages(value:ChoiceMessages|undefined):ChoiceMessages|undefined{
 if(value===undefined)return undefined;
 if(!value||typeof value!=='object'||(Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null))throw TypeError('Invalid choice messages');
 const descriptors=Object.getOwnPropertyDescriptors(value),result:ChoiceMessages={};
 for(const key of Reflect.ownKeys(descriptors)){
  if(typeof key!=='string'||!keys.includes(key as keyof ChoiceMessages))throw TypeError('Unknown choice message');
  const d=descriptors[key];if(!('value' in d)||d.value!==undefined&&typeof d.value!=='string')throw TypeError('Invalid choice message '+key);
  if(d.value!==undefined)result[key as keyof ChoiceMessages]=d.value
 }
 return result
}
