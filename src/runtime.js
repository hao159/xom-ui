import { installStrictDateInput } from './date-input.js';
import { Grid, installGrid } from './grid.js';
import { setTheme, getTheme, resetTheme, getThemePresets } from './theme.js';
import { createIcon, iconNames, hasIcon, registerCoreIcons } from './icons.js';
import { createEmptyState,renderEmptyState,emptyStateTemplate,withPickerEmptyState,installEmptyState } from './empty-state.js';

export const version = '0.5.0';
export const coreVersion = '2026.4.1214';
const widgets = ['DatePicker', 'DateTimePicker', 'DropDownList', 'MultiSelect', 'AutoComplete', 'ComboBox'];
let active;

export function browserWindow() {
  if (typeof window === 'undefined' || !window.document) {
    throw new Error('Xóm UI runs in a browser. Call install() after the DOM is available.');
  }
  return window;
}

export function supportedJQuery(jq) {
  const [major, minor] = String(jq?.fn?.jquery || '').split('.').map(Number);
  return typeof jq === 'function' && !!jq.fn && (
    (major === 1 && minor >= 10) || major === 2 || (major === 3 && minor <= 6)
  );
}

export function prepareJQuery(candidate) {
  const win = browserWindow();
  if (!supportedJQuery(candidate)) {
    throw new Error('Xóm UI requires jQuery 1.10–3.6.x (tested with 3.6.4). Load one supported jQuery instance.');
  }
  if (win.jQuery && win.jQuery !== candidate) {
    throw new Error('Different global jQuery instance detected. Call install(window.jQuery) or remove the duplicate jQuery import.');
  }
  if (!win.jQuery) win.jQuery = candidate;
  // Never overwrite an alias held by another library (noConflict support).
  if (typeof win.$ === 'undefined') win.$ = candidate;
  return candidate;
}

export function coreState(jq) {
  const win = browserWindow();
  const kd = win.kendo;
  const ready = typeof kd?.data?.DataSource === 'function' &&
    widgets.every(name => typeof kd?.ui?.[name] === 'function' && typeof jq.fn['kendo' + name] === 'function');
  if (ready) return 'ready';
  if (kd || widgets.some(name => jq.fn['kendo' + name])) return 'partial';
  return 'absent';
}

export function assertNoPartialCore(jq) {
  if (coreState(jq) === 'partial') {
    throw new Error('An incomplete Kendo runtime is already loaded. Load either Xóm UI or a complete compatible Kendo Core, not overlapping widget script bundles.');
  }
}

export function finishInstall(jq, options = {}) {
  const win = browserWindow();
  const kd = win.kendo;
  if (coreState(jq) !== 'ready') throw new Error('Official Kendo UI Core widgets did not load correctly.');
  if (kd.jQuery && kd.jQuery !== jq && !Object.prototype.isPrototypeOf.call(jq.fn, kd.jQuery.fn)) {
    throw new Error('Kendo UI Core uses a different jQuery instance; refusing to patch the wrong plugin registry.');
  }
  // Core intentionally derives a Kendo-specific jQuery subclass from jq.fn.
  // Object identity alone is not a duplicate-registry test.
  // The authored Grid always exposes xomGrid. Its installer must not replace
  // an existing kendoGrid function or existing Kendo UI widget registration.
  if (!active || active.$ !== jq || active.kendo !== kd) {
    installGrid(jq, kd);
    installEmptyState(jq);
    active = Object.freeze({
      version, coreVersion: kd.version || coreVersion, $: jq, kendo: kd,
      Grid, DataSource: kd.data.DataSource,
      DatePicker: kd.ui.DatePicker, DateTimePicker: kd.ui.DateTimePicker,
      DropDownList: kd.ui.DropDownList, MultiSelect: kd.ui.MultiSelect,
      setTheme, getTheme, resetTheme, getThemePresets, createIcon, iconNames, hasIcon, applyCoreIcons,createEmptyState,renderEmptyState,emptyStateTemplate,withPickerEmptyState,
      AutoComplete: kd.ui.AutoComplete, ComboBox: kd.ui.ComboBox
    });
  }
  if (typeof options.coreIcons === 'boolean') applyCoreIcons(options.coreIcons);
  if (typeof options.strictDateInput === 'boolean') installStrictDateInput(jq, kd, options.strictDateInput);
  if (options.culture !== undefined) setCulture(options.culture);
  if (options.theme !== undefined) setTheme(options.theme);
  return active;
}

export function getRuntime() {
  if (!active) throw new Error('Xóm UI is not initialized. Call await install() first.');
  return active;
}

export function applyCoreIcons(enabled = true) {
  getRuntime();
  return registerCoreIcons(browserWindow().document, enabled);
}

export function setCulture(culture) {
  const {kendo} = getRuntime();
  if (typeof culture !== 'string' || !kendo.cultures?.[culture]) {
    throw new RangeError('Culture not registered: ' + String(culture));
  }
  kendo.culture(culture);
  return kendo.culture();
}

export function createGrid(element, options = {}) {
  return createWidget(element, 'xomGrid', options);
}
export function createDatePicker(element, options = {}) {
  return createWidget(element, 'kendoDatePicker', options);
}
export function createDateTimePicker(element, options = {}) {
  return createWidget(element, 'kendoDateTimePicker', options);
}
export function createDropDownList(element, options = {}) {
  return createWidget(element, 'kendoDropDownList', withPickerEmptyState(options));
}
export function createMultiSelect(element, options = {}) {
  return createWidget(element, 'kendoMultiSelect', withPickerEmptyState(options));
}

export function createAutoComplete(element, options = {}) {
  return createWidget(element, 'kendoAutoComplete', withPickerEmptyState(options));
}
export function createComboBox(element, options = {}) {
  return createWidget(element, 'kendoComboBox', withPickerEmptyState(options));
}

function createWidget(element, name, options) {
  const {$} = getRuntime();
  const node = $(element);
  if (node.length !== 1) throw new Error('A single matching element is required for ' + name);
  node[name](options);
  return node.data(name);
}

export function createDataSource(options = {}) {
  const {DataSource} = getRuntime();
  return new DataSource(options);
}
export { Grid };
export { setTheme, getTheme, resetTheme, getThemePresets, createIcon, iconNames, hasIcon };
export {createEmptyState,renderEmptyState,emptyStateTemplate,withPickerEmptyState};
