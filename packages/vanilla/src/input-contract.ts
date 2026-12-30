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
export function applyInputAppearance(element:HTMLElement,input:HTMLInputElement,opts:InputAppearanceOptions,defaultMode?:InputMode){
 if(opts.size!==undefined)element.dataset.xvSize=opts.size;
 if(opts.rounded!==undefined)element.dataset.xvRounded=opts.rounded;
 if(opts.fillMode!==undefined)element.dataset.xvFill=opts.fillMode;
 if(opts.inputMode!==undefined||defaultMode!==undefined)input.inputMode=opts.inputMode??defaultMode!;
 if(element===input&&(opts.size!==undefined||opts.rounded!==undefined||opts.fillMode!==undefined))element.classList.add('xv-input-appearance')
}
