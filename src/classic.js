import {
  prepareJQuery, finishInstall, getRuntime, setCulture, Grid, version, coreVersion,
  createGrid, createDatePicker, createDateTimePicker, createDropDownList, createMultiSelect, createAutoComplete, createComboBox, createDataSource
} from './runtime.js';

const runtime = finishInstall(prepareJQuery(window.jQuery));
window.HaoUI = Object.freeze({
  ...runtime, version, coreVersion: runtime.coreVersion, Grid,
  getRuntime, setCulture, createGrid, createDatePicker, createDateTimePicker,
  createDropDownList, createMultiSelect, createAutoComplete, createComboBox, createDataSource,
  install(jq = window.jQuery, options = {}) { return finishInstall(prepareJQuery(jq), options); }
});
