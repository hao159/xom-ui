import { normalizeTheme, themeAttribute, presetAttribute, themeProperties, themeDefaults, presetDefaults, getThemePresets } from './theme-tokens.js';
import { hasThemePreset } from './theme-presets.js';

// State is per document root. No storage, document mutation on import, or media
// listener: CSS media rules handle system preference even while widgets are open.
const managed = new WeakMap();
function rootOrNull() {
  return typeof document==='undefined' ? null : document.documentElement;
}
const modeIsKnown=mode=>mode==='light'||mode==='dark'||mode==='system';
function resolvedMode(root,mode) {
  if(mode!=='system')return mode;
  return root.ownerDocument.defaultView?.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light';
}
function snapshot(root,mode,preset,palettes) {
  const resolved=resolvedMode(root,mode);
  const source=palettes?.[resolved]??presetDefaults(preset,resolved);
  // The API returns semantic user-facing tokens, not implementation-derived CSS.
  const tokens=Object.fromEntries(Object.keys(themeDefaults[resolved]).map(k=>[k,source[k]]));
  return Object.freeze({mode,preset,resolvedMode:resolved,tokens:Object.freeze(tokens)});
}

/**
 * Apply the optional document-wide theme for Hao Grid and the official Core
 * controls. Validates before changing the page. Application layout and storage
 * are not modified. Calling again replaces (rather than merges) overrides.
 */
export function setTheme(input) {
  const root=rootOrNull();
  if(!root)throw new Error('Hao UI themes require a browser document.');
  // CSS-only applications can instead use data-hao-ui-theme on <html>.
  const config=normalizeTheme(input);
  let state=managed.get(root);
  if(!state){
    state={attribute:root.getAttribute(themeAttribute),presetAttribute:root.getAttribute(presetAttribute),original:new Map(),applied:new Map()};
    managed.set(root,state);
  }
  for(const mode of ['light','dark']){
    for(const [name,value] of themeProperties(mode,config.palettes[mode])){
      const style=root.style;
      if(!state.original.has(name))state.original.set(name,[style.getPropertyValue(name),style.getPropertyPriority(name)]);
      style.setProperty(name,value);
      state.applied.set(name,style.getPropertyValue(name));
    }
  }
  root.setAttribute(themeAttribute,config.mode);
  root.setAttribute(presetAttribute,config.preset);
  state.config=config;
  return snapshot(root,config.mode,config.preset,config.palettes);
}
export function getTheme() {
  const root=rootOrNull();
  const mode=root?.getAttribute(themeAttribute);
  if(!root||!modeIsKnown(mode))return null;
  const state=managed.get(root);
  const attribute=root.getAttribute(presetAttribute);
  const preset=hasThemePreset(attribute)?attribute:'hao';
  return snapshot(root,mode,preset,state?.config?.palettes);
}
/** Restore any pre-existing declarations/attribute which the API replaced. */
export function resetTheme() {
  const root=rootOrNull();
  if(!root)return null;
  const state=managed.get(root);
  if(!state)return getTheme();
  if(root.getAttribute(themeAttribute)===state.config.mode){
    if(state.attribute===null)root.removeAttribute(themeAttribute);
    else root.setAttribute(themeAttribute,state.attribute);
  }
  if(root.getAttribute(presetAttribute)===state.config.preset){
    if(state.presetAttribute===null)root.removeAttribute(presetAttribute);
    else root.setAttribute(presetAttribute,state.presetAttribute);
  }
  for(const [name,[original,priority]] of state.original){
    // Do not clobber a value the application deliberately changed meanwhile.
    if(root.style.getPropertyValue(name)!==state.applied.get(name)||root.style.getPropertyPriority(name)!=='')continue;
    if(original)root.style.setProperty(name,original,priority);
    else root.style.removeProperty(name);
  }
  managed.delete(root);
  return getTheme();
}

export { getThemePresets };
