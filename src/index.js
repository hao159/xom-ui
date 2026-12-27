import bundledJQuery from 'jquery';
import {
  browserWindow, prepareJQuery, coreState, assertNoPartialCore, finishInstall
} from './runtime.js';

let installing;
let installedJQuery;

// Live bindings are filled after install() completes. They are undefined on
// SSR; importing the package does not create a DOM or initialize Kendo.
export let $, kendo, DataSource, DatePicker, DateTimePicker, DropDownList, MultiSelect, AutoComplete, ComboBox;

export async function install(jq, options = {}) {
  const win = browserWindow();
  // Use the application's existing jQuery registry when one already exists.
  // This matters for script-tag applications that add a module later.
  const selected = prepareJQuery(jq || win.jQuery || bundledJQuery);
  if (installing && installedJQuery !== selected) {
    throw new Error('Xóm UI already initialized for a different jQuery instance.');
  }
  if (!installing) {
    installedJQuery = selected;
    installing = (async () => {
      assertNoPartialCore(selected);
      const ownsCore = coreState(selected) === 'absent';
      if (ownsCore) await import('./core-widgets.js');
      if (!win.kendo.cultures?.['vi-VN']) await import('./cultures-vi.js');
      return finishInstall(selected, {coreIcons: ownsCore && options.coreIcons !== false, strictDateInput: ownsCore && options.strictDateInput !== false});
    })();
  }
  const runtime = await installing;
  ({$, kendo, DataSource, DatePicker, DateTimePicker, DropDownList, MultiSelect, AutoComplete, ComboBox} = runtime);
  return finishInstall(selected, options);
}

export {
  Grid, version, coreVersion, getRuntime, setCulture, setTheme, getTheme, resetTheme, getThemePresets,
  createIcon, iconNames, hasIcon, applyCoreIcons,
  createEmptyState,renderEmptyState,emptyStateTemplate,withPickerEmptyState,
  createGrid, createDatePicker, createDateTimePicker,
  createDropDownList, createMultiSelect, createAutoComplete, createComboBox, createDataSource
} from './runtime.js';
