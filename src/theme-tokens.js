/** Original Xóm UI design tokens. This module deliberately has no DOM access. */
import { themePresetDefinitions, hasThemePreset, getPresetDefinition } from './theme-presets.js';
const shared = Object.freeze({
  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif',
  fontSize: 14, radius: 8, density: 'comfortable'
});
export const themeDefaults = Object.freeze({
  light: Object.freeze({
    ...shared,
    accent: '#126c65', surface: '#ffffff', surfaceAlt: '#f2f6fa',
    text: '#182534', muted: '#506176', border: '#d2dce7',
    danger: '#a9253d', warning: '#87560b', success: '#197548', info: '#245bb7'
  }),
  dark: Object.freeze({
    ...shared,
    accent: '#65d7c3', surface: '#182434', surfaceAlt: '#223247',
    text: '#edf3fa', muted: '#b7c6d8', border: '#40546c',
    danger: '#ff9eaf', warning: '#f3c46e', success: '#86deb0', info: '#95bdfa'
  })
});
const modes = new Set(['light','dark','system']);
const densities = Object.freeze({
  compact: {controlHeight:30, actionHeight:26, cellY:3, cellX:9, panelY:4, panelX:10, gap:5, space:3.5},
  comfortable: {controlHeight:34, actionHeight:28, cellY:4, cellX:11, panelY:5, panelX:12, gap:6, space:4},
  spacious: {controlHeight:38, actionHeight:30, cellY:6, cellX:13, panelY:6, panelX:14, gap:8, space:4.5}
});
const colorKeys = new Set(['accent','surface','surfaceAlt','text','muted','border','danger','warning','success','info']);
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const isRecord = v => v != null && typeof v === 'object' && !Array.isArray(v);

function hex(value,key) {
  if (typeof value !== 'string' || !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) {
    throw new TypeError('Theme token '+key+' must be an opaque #RGB or #RRGGBB color.');
  }
  const raw = value.slice(1).toLowerCase();
  return '#'+(raw.length===3 ? raw.split('').map(c=>c+c).join('') : raw);
}
function channels(color) {
  return [1,3,5].map(start=>parseInt(color.slice(start,start+2),16));
}
function luminance(color) {
  const parts=channels(color).map(n=>n/255).map(n=>n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4);
  return parts[0]*0.2126+parts[1]*0.7152+parts[2]*0.0722;
}
export function themeContrast(a,b) {
  const l1=luminance(a), l2=luminance(b);
  return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
}
function mix(a,b,amount) {
  const second=channels(b);
  return '#'+channels(a).map((v,i)=>Math.round(v*(1-amount)+second[i]*amount).toString(16).padStart(2,'0')).join('');
}
const contrastOn = color => themeContrast(color,'#000000')>=themeContrast(color,'#ffffff')?'#000000':'#ffffff';
function readableOn(color, backgrounds, minimum=4.5, fallback=contrastOn(backgrounds[0])) {
  const valid=c=>backgrounds.every(bg=>themeContrast(c,bg)>=minimum);
  if(valid(color))return color;
  // Prefer the nearest tint or shade which stays legible on all specified surfaces.
  for(let i=1;i<=100;i++){
    for(const target of ['#000000','#ffffff']){
      const tryColor=mix(color,target,i/100);
      if(valid(tryColor))return tryColor;
    }
  }
  // Extremely mixed custom backgrounds may have no common tint. Such palettes
  // are constrained by validation of text and muted; a valid text color exists.
  return fallback;
}
function readableBlend(bg, tint, weight, text, muted) {
  for(let i=100;i>=0;i--){
    const value=mix(bg,tint,weight*i/100);
    if(themeContrast(text,value)>=4.5 && themeContrast(muted,value)>=4.5)return value;
  }
  return bg;
}

export function normalizeTheme(input) {
  const options=typeof input==='string'?{mode:input}:input;
  if(!isRecord(options)) throw new TypeError('Theme must be light, dark, system, or an options object.');
  for(const key of Object.keys(options)) {
    if (!['mode','preset','tokens','light','dark'].includes(key)) throw new TypeError('Unknown theme option: '+key);
  }
  const mode = options.mode??'light';
  const preset = options.preset??'xom';
  if(!hasThemePreset(preset)) throw new RangeError('Unknown theme preset: '+String(preset));
  if(!modes.has(mode)) throw new RangeError('Theme mode must be light, dark, or system.');
  const common = normalizeTokens(options.tokens);
  const light = normalizeTokens(options.light);
  const dark = normalizeTokens(options.dark);
  const palettes = {
    light: makePalette('light',{...(mode==='dark'?{}:common),...light},preset),
    dark: makePalette('dark',{...(mode==='light'?{}:common),...dark},preset)
  };
  return {mode,preset, tokens:common, light, dark, palettes};
}
function normalizeTokens(input) {
  if(input===undefined)return {};
  if(!isRecord(input)) throw new TypeError('Theme tokens must be an object.');
  const tokens={};
  for(const key of Object.keys(input)){
    const value=input[key];
    if(colorKeys.has(key)) tokens[key]=hex(value,key);
    else if(key==='fontFamily'){
      // Font names, commas and quoting only: avoid CSS functions, escapes or
      // property separators in a string that will be assigned to a CSS variable.
      if(typeof value!=='string'||!value.trim()||value.length>240||
        !/^[\p{L}\p{N}\p{M}\s'",_-]+$/u.test(value)||/[\x00-\x1f\x7f]/.test(value)){
        throw new TypeError('Theme fontFamily must be a normal CSS font-family list.');
      }
      tokens[key]=value.trim();
    } else if(key==='fontSize'||key==='radius'){
      const [min,max]=key==='fontSize'?[12,20]:[0,24];
      if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max){
        throw new RangeError('Theme '+key+' must be '+min+'–'+max+' pixels.');
      }
      tokens[key]=value;
    } else if(key==='density'){
      if(typeof value!=='string'||!own(densities,value)) throw new RangeError('Theme density must be compact, comfortable, or spacious.');
      tokens[key]=value;
    } else throw new TypeError('Unknown theme token: '+key);
  }
  return tokens;
}
export function presetDefaults(preset,mode) {
  return {...themeDefaults[mode],...(getPresetDefinition(preset)?.[mode]??{})};
}
const presetInfo=Object.freeze(themePresetDefinitions.map(definition=>{
  const info=mode=>{const {accent,surface,surfaceAlt,radius,density,fontSize}=presetDefaults(definition.id,mode);return Object.freeze({accent,surface,surfaceAlt,radius,density,fontSize})};
  return Object.freeze({id:definition.id,name:definition.name,description:definition.description,light:info('light'),dark:info('dark')});
}));
export function getThemePresets(){return presetInfo}

function makePalette(mode,custom={},preset='xom') {
  const profile=getPresetDefinition(preset)?.layout??{};
  const tokens={...presetDefaults(preset,mode),...custom};
  const {surface,surfaceAlt,text,muted,accent,danger,warning,success,info}=tokens;
  const backgrounds=[surface,surfaceAlt];
  for(const key of ['text','muted']) {
    if(backgrounds.some(bg=>themeContrast(tokens[key],bg)<4.5)){
      throw new RangeError('Theme '+mode+' '+key+' must contrast at least 4.5:1 against surface and surfaceAlt; adjust the palette or specify a mode-specific override.');
    }
  }
  const onAccent=contrastOn(accent);
  const opposite=onAccent==='#ffffff'?'#000000':'#ffffff';
  const hover=readableBlend(surface,text,.065,text,muted);
  const selected=readableBlend(surface,accent,.18,text,muted);
  const selectedHover=readableBlend(surface,accent,.25,text,muted);
  const dangerSurface=readableBlend(surface,danger,.12,text,muted);
  const warningSurface=readableBlend(surface,warning,.15,text,muted);
  const successSurface=readableBlend(surface,success,.14,text,muted);
  const infoSurface=readableBlend(surface,info,.14,text,muted);
  const paletteColors={...tokens,hover,selected,selectedHover};
  const pick=(key,fallback)=>paletteColors[profile[key]??fallback];
  // Distinct appearance profiles use the same validated semantic palette.
  // The defaults intentionally match the v0.3 Xóm Classic values.
  const elevations={
    minimal:mode==='dark'?'0 6px 24px rgb(0 0 0 / .35)':'0 5px 16px rgb(19 27 37 / .12)',
    soft:mode==='dark'?'0 18px 50px rgb(0 0 0 / .45)':'0 14px 42px rgb(45 39 94 / .14)',
    tonal:mode==='dark'?'0 12px 32px rgb(0 0 0 / .44)':'0 10px 28px rgb(53 35 69 / .14)',
    crisp:mode==='dark'?'0 6px 18px rgb(0 0 0 / .42)':'0 5px 15px rgb(19 27 37 / .16)',
    classic:mode==='dark'?'0 8px 23px rgb(0 0 0 / .38)':'0 8px 23px rgb(23 45 74 / .13)',
    warm:mode==='dark'?'0 12px 33px rgb(0 0 0 / .42)':'0 9px 24px rgb(91 50 25 / .14)'
  };
  const shadow=elevations[profile.elevation]??(mode==='dark'?'0 14px 42px rgb(0 0 0 / .44)':'0 12px 36px rgb(29 48 68 / .16)');
  const gridShadow=profile.elevation==='soft'?(mode==='dark'?'0 5px 18px rgb(0 0 0 / .23)':'0 4px 16px rgb(45 39 94 / .08)'):profile.elevation==='crisp'?(mode==='dark'?'0 1px 3px rgb(0 0 0 / .22)':'0 1px 3px rgb(19 27 37 / .10)'):'none';
  const fontWeight=profile.buttonWeight??500;
  return {
    ...tokens, hover, selected, selectedHover, dangerSurface, warningSurface, successSurface, infoSurface,
    onAccent, accentHover:mix(accent,opposite,.09), accentActive:mix(accent,opposite,.16),
    accentText:readableOn(accent,[...backgrounds,hover,selected,selectedHover],4.5,text),
    controlBorder:readableOn(tokens.border,backgrounds,3,text),
    dangerText:readableOn(danger,[...backgrounds,dangerSurface],4.5,text),
    warningText:readableOn(warning,[...backgrounds,warningSurface],4.5,text),
    successText:readableOn(success,[...backgrounds,successSurface],4.5,text),
    infoText:readableOn(info,[...backgrounds,infoSurface],4.5,text),
    onDanger:contrastOn(danger),onWarning:contrastOn(warning),onSuccess:contrastOn(success),onInfo:contrastOn(info),
    colorScheme:mode,
    shadow, gridShadow,
    backdrop:mode==='dark'?'rgb(0 0 0 / .62)':'rgb(19 35 53 / .42)',
    ...densities[tokens.density],
    controlRadius:Math.round(tokens.radius*(profile.controlRatio??.75)),
    buttonRadius:Math.round(tokens.radius*(profile.buttonRatio??.75)),
    headerSurface:pick('header','surfaceAlt'), panelSurface:pick('panel','surfaceAlt'),
    stripeSurface:pick('stripe','surfaceAlt'), inputSurface:pick('input','surface'), pickerSurface:pick('picker','surfaceAlt'),
    chipSurface:pick('chip','selected'), inlineRule:profile.inlineRule??1,
    buttonWeight:String(fontWeight),headerWeight:String(profile.headerWeight??650),focusWidth:profile.focusWidth??2
  };
}
const kebab = key => key.replace(/[A-Z]/g,m=>'-'+m.toLowerCase());
const cssValue=(key,value)=>typeof value==='number'?value+'px':value;
export const themeAttribute='data-xom-ui-theme';
export const presetAttribute='data-xom-ui-preset';
export const themeSelector='html:is([data-xom-ui-theme="light"],[data-xom-ui-theme="dark"],[data-xom-ui-theme="system"])';
export function themeProperties(mode,palette) {
  return Object.entries(palette).map(([key,value])=>['--xom-ui-config-'+mode+'-'+kebab(key),cssValue(key,value)]);
}
/** Build-time only: declarative default themes share the API's derived palette. */
export function buildThemeVariablesCSS() {
  const block=(mode,selector,preset='xom')=>selector+' {\n'+Object.entries(makePalette(mode,{},preset)).map(([key,value])=>{
    const token=kebab(key);
    return '  --xom-ui-'+token+': var(--xom-ui-config-'+mode+'-'+token+', '+cssValue(key,value)+');';
  }).join('\n')+'\n}\n';
  const light='html:is([data-xom-ui-theme="light"],[data-xom-ui-theme="system"])';
  const dark='html[data-xom-ui-theme="dark"]';
  const system='html[data-xom-ui-theme="system"]';
  let css='/* Xóm UI opt-in semantic palettes. Generated from theme-tokens.js. */\n';
  for(const def of themePresetDefinitions){
    const selectorSuffix=def.id==='xom'?'':'[data-xom-ui-preset="'+def.id+'"]';
    css+=block('light',light+selectorSuffix,def.id)+block('dark',dark+selectorSuffix,def.id)+
      '@media (prefers-color-scheme: dark) {\n'+block('dark',system+selectorSuffix,def.id)+'}\n';
  }
  return css;
}
