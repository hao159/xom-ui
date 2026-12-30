/** Shared vocabulary for independently composed native inputs. */
export type InputSize='small'|'medium'|'large';
export type InputRounded='none'|'small'|'medium'|'large'|'full';
export type InputFillMode='solid'|'outline'|'flat';
export type InputMode='none'|'text'|'decimal'|'numeric'|'tel'|'search'|'email'|'url';
export interface InputAppearanceOptions{
 size?:InputSize;rounded?:InputRounded;fillMode?:InputFillMode;inputMode?:InputMode;
}
/** Shared field options, not a prescription for component-specific validation. */
export interface InputFieldOptions extends InputAppearanceOptions{
 label?:string;placeholder?:string;disabled?:boolean;readonly?:boolean;
}
/** Live field-only patch. Omitted/undefined leaves unchanged, null restores component default. */
export type InputFieldPatch={ [K in keyof InputFieldOptions]?:InputFieldOptions[K]|null };
/** Structural lifecycle: consumers can manage different native controls together. */
export interface WidgetLifecycle{
 readonly element:HTMLElement;
 focus():void;
 enable(value?:boolean):void;
 setReadonly(value?:boolean):void;
 readonly(value?:boolean):void;
 destroy():void;
}
/** Programmatic setValue is silent unless emit is explicitly true. */
export interface ValueWidget<V> extends WidgetLifecycle{
 readonly input:HTMLInputElement;
 value():V;
 setValue(value:V,emit?:boolean):void;
}
export interface ValidatedValueWidget<V> extends ValueWidget<V>{valid():boolean}
/** Opt-in live field configuration capability; existing ValueWidget implementers stay compatible. */
export interface FieldConfigurable{getFieldOptions():InputFieldOptions;setFieldOptions(patch:InputFieldPatch):void}
export interface ConfigurableValueWidget<V> extends ValueWidget<V>,FieldConfigurable{}
/** Typed committed change context shared without weakening value identity. */
export interface WidgetValueChangeEvent<S,V,Source extends string>{
 readonly sender:S;readonly previous:V;readonly value:V;readonly source:Source;
}
const appearanceValues={
 size:['small','medium','large'],
 rounded:['none','small','medium','large','full'],
 fillMode:['solid','outline','flat'],
 inputMode:['none','text','decimal','numeric','tel','search','email','url']
} as const;
type AppearanceKey=keyof typeof appearanceValues;
const appearanceKeys=Object.keys(appearanceValues) as AppearanceKey[];
export function validateInputAppearance(opts:InputAppearanceOptions,context='input'){
 for(const key of appearanceKeys){const v=opts[key];if(v!==undefined&&!(appearanceValues[key] as readonly unknown[]).includes(v))throw RangeError('Invalid '+context+' appearance: '+key)}
}
/** Strict detached projection for a nested shared preset, never arbitrary widget configuration. */
export function snapshotInputAppearance(value:InputAppearanceOptions|undefined):InputAppearanceOptions{
 if(value===undefined)return {};
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.getPrototypeOf(value)!==Object.prototype&&Object.getPrototypeOf(value)!==null)throw TypeError('Invalid inputAppearance object');
 const result:InputAppearanceOptions={};
 for(const key of Reflect.ownKeys(value)){const d=Object.getOwnPropertyDescriptor(value,key);if(typeof key!=='string'||!appearanceKeys.includes(key as AppearanceKey)||!d||!('value' in d))throw TypeError('Invalid inputAppearance option');if(d.value!==undefined)Object.defineProperty(result,key,{value:d.value,enumerable:true,writable:true,configurable:true})}
 validateInputAppearance(result,'shared input');return result
}
const fieldKeys=[...appearanceKeys,'label','placeholder','disabled','readonly'] as const;
type FieldKey=typeof fieldKeys[number];
/** Requested field state only, not an arbitrary clone of component/source options. */
export function fieldOptionsSnapshot(opts:InputFieldOptions,disabled:boolean,readonly:boolean):InputFieldOptions{
 const result:InputFieldOptions={disabled,readonly};for(const key of [...appearanceKeys,'label','placeholder'] as const){const value=opts[key];if(value!==undefined)Object.defineProperty(result,key,{value,enumerable:true,writable:true,configurable:true})}return result
}
/** Validate every own data property before publishing any changes. */
export function mergeFieldOptions(current:InputFieldOptions,patch:InputFieldPatch):InputFieldOptions{
 if(!patch||typeof patch!=='object'||Array.isArray(patch)||Object.getPrototypeOf(patch)!==Object.prototype&&Object.getPrototypeOf(patch)!==null)throw TypeError('Invalid field options patch');
 const next:InputFieldOptions={...current};
 for(const key of Reflect.ownKeys(patch)){
  const d=Object.getOwnPropertyDescriptor(patch,key);if(typeof key!=='string'||!fieldKeys.includes(key as FieldKey)||!d||!('value' in d))throw TypeError('Invalid field option');
  const v=d.value;if(v===undefined)continue;
  if(v===null){if(key==='disabled'||key==='readonly')Object.defineProperty(next,key,{value:false,enumerable:true,writable:true,configurable:true});else delete next[key as FieldKey];continue}
  if(key==='disabled'||key==='readonly'){if(typeof v!=='boolean')throw TypeError('Invalid field interaction option')}
  else if(key==='label'||key==='placeholder'){if(typeof v!=='string'||v.length>1024)throw TypeError('Invalid field text option')}
  else if(!(appearanceValues[key as AppearanceKey] as readonly unknown[]).includes(v))throw RangeError('Invalid field appearance: '+key);
  Object.defineProperty(next,key,{value:v,enumerable:true,writable:true,configurable:true})
 }
 validateInputAppearance(next,'field');return next
}
/** Replace only the shared field keys on the widget-owned config; other options stay intact. */
export function updateFieldConfig(opts:InputFieldOptions,next:InputFieldOptions){
 for(const key of fieldKeys){if(next[key]===undefined)delete opts[key];else Object.defineProperty(opts,key,{value:next[key],enumerable:true,writable:true,configurable:true})}
}
export function applyInputAppearance(element:HTMLElement,input:HTMLInputElement,opts:InputAppearanceOptions,defaultMode?:InputMode,replace=false){
 for(const [property,key] of [['xvSize','size'],['xvRounded','rounded'],['xvFill','fillMode']] as const){
  if(opts[key]!==undefined)element.dataset[property]=opts[key];else if(replace)delete element.dataset[property]
 }
 if(opts.inputMode!==undefined||defaultMode!==undefined)input.inputMode=opts.inputMode??defaultMode!;else if(replace)input.removeAttribute('inputmode');
 if(element===input&&(opts.size!==undefined||opts.rounded!==undefined||opts.fillMode!==undefined))element.classList.add('xv-input-appearance')
}
