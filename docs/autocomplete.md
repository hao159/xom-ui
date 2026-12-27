# AutoComplete, ComboBox và bộ lọc có gợi ý

Hai widget bổ sung AutoComplete và ComboBox sử dụng Kendo UI Core Apache-2.0 nguyên bản. DropDownList/MultiSelect giữ API Core thật, gồm filter, minLength, delay, data source, keyboard và template. Không dùng mã nguồn Grid thương mại.

## Widget standalone

Classic browser:

    $('#customer').kendoAutoComplete({
      dataSource: ['Nguyễn Minh Anh', 'Trần Thu Hà'],
      filter: 'contains', minLength: 2, delay: 200
    });
    $('#branch').kendoComboBox({
      dataSource: [{ id: 1, name: 'Hà Nội' }, { id: 2, name: 'Huế' }],
      dataTextField: 'name', dataValueField: 'id', filter: 'contains'
    });
    $('#region').kendoDropDownList({ dataSource: ['Hà Nội','Huế'], filter: 'contains' });
    $('#tags').kendoMultiSelect({ dataSource: ['Mới','Đã trả'], filter: 'contains' });

Npm/TypeScript:

    import $ from 'jquery';
    import { install, createAutoComplete, createComboBox } from '@hao159/xom-ui';
    import '@hao159/xom-ui/style.css';
    await install($);
    const ac = createAutoComplete('#customer', { dataSource: ['An', 'Bình'], filter: 'contains' });
    const cb = createComboBox('#branch', { dataSource: ['Đà Nẵng', 'Huế'], filter: 'contains' });

The runtime must include all six advertised controls. Existing Core installations that include them can be reused; partial/overlapping runtime is refused rather than replacing installed plugins.

## Filter row and filter menu

String columns use Core AutoComplete. Local suggestions are deduplicated by text at search time from underlying records, including records beyond the current local page. The original Grid DataSource is never mutated by a suggestion query. Enter, Tab/blur, or choosing a suggestion commits the row filter; the filter menu retains its explicit Apply button. Numeric/date/boolean keep typed inputs.

    $('#orders').xomGrid({
      dataSource: { data: orders, pageSize: 20 },
      columns: [{
        field: 'customer',
        filterable: {
          cell: {
            operator: 'eq', // actual Grid query
            suggestionOperator: 'contains', // independent lookup
            minLength: 2, delay: 250, autoWidth: true, inputWidth: 160,
            maxSuggestions: 30
          }
        }
      }],
      filterable: { mode: 'menu, row' }
    });

Cell options apply to both row and menu by default; override menu lookup with columns.filterable.autocomplete (Xóm-specific). Disable row with cell.autocomplete:false, menu with columns.filterable.autocomplete:false, or all with filterable.autocomplete:false. Free-text filtering remains. Plain string/number row inputs (without a suggestion/custom widget) filter as you type by default, using one debounced query per field after 300 ms. Set `filterable: {mode:"row",rowDebounce:300}` globally, or `columns.filterable.cell.debounce` per column (number in ms, 0–5000; `false` restores change/Enter). This debounce is separate from the suggestion endpoint delay. Enter commits immediately, clear cancels a pending draft, and blur after an unchanged commit does not request the same filter again. IME composition waits until the composed text is complete; date/boolean and AutoComplete/custom widget selection behavior stay unchanged. Remote data still uses normal bounded filter queries, not a fetch-all search. Suggestion operator defaults to startswith and does not change the actual filter operator. Explicit ignoreCase:false affects matching and the string query.

### Dedicated lookup endpoint for large/virtual Grids

The record API is never scanned or queried for suggestions. Without a dedicated source, remote/virtual records have plain free-text filters. No huge dataset fetch or misleading partial current-page suggestions.

    const customerLookup = {
      transport: {
        read: { url: '/api/customers/suggest', type: 'POST', contentType: 'application/json' },
        parameterMap: query => JSON.stringify(query)
      },
      schema: { data: 'items', total: 'total' },
      serverFiltering: true
    };
    $('#orders').xomGrid({
      dataSource: {
        transport: { read: { url: '/api/orders' } },
        serverPaging: true, serverFiltering: true, pageSize: 50,
        schema: { data: 'items', total: 'total', model: { fields: { customer: { type: 'string' } } } }
      },
      filterable: { mode: 'menu, row' },
      columns: [{
        field: 'customer',
        filterable: {
          cell: {
            dataSource: customerLookup, dataTextField: 'name',
            operator: 'eq', suggestionOperator: 'contains',
            minLength: 2, delay: 250, maxSuggestions: 25
          }
        }
      }]
    });

The dedicated service receives Core DataSource filter descriptors on dataTextField, skip:0, take:25, page:1, pageSize:25. Return authorized, distinct, matching records and honor bounds, e.g. {items:[{name:"Nguyễn Minh Anh"}],total:1}. Validate operators, field names, text length, cap and authorization server side; never concatenate filters as SQL.

Browser results are limited (default 50, configurable 1–200); search term length is capped (default 512 chars, configurable maxTermLength). Obsolete generation results are not displayed; old suggestions disappear when typing, including after timeout, close or destroy. Timeout defaults to ten seconds, configurable requestTimeout. A custom transport function must complete even on errors; an outstanding timed-out custom read cannot spawn unlimited overlapping physical reads.

dataSource can be a local array, local config or dedicated Core DataSource. Live supplied sources are not mutated. A remote source config is cloned as an isolated read-only request; read transport, parameterMap, schema and initial filter are preserved, no write or other event handlers. Local sources search their underlying data independently of existing filters. Remote requires explicit serverFiltering:true and a read transport; using the Grid's own DataSource or an unsafe source config falls back to text input. A dedicated initial remote filter is AND-combined with the lookup search. Suggestions must be strings, selected via dataTextField. The actual Grid value is the chosen text.

Errors leave filtering usable and emit filterSuggestionError with field, scope (row/menu), error. Plain default item text is escaped; trusted custom widget templates and standalone Core widgets follow their own upstream rules.

### Custom filter UI

Menu callback:

    { field:'regionId', filterable: {
      extra:false,
      ui(element) {
        element.kendoDropDownList({
          dataSource: [{id:1,name:'Hà Nội'},{id:2,name:'Huế'}],
          dataValueField:'id', dataTextField:'name', filter:'contains'
        });
      }
    }}

For the row, use cell.template(args) and mount a Core widget on args.element. The convenience args.dataSource is bounded and local; use an explicitly configured independent lookup for remote custom controls. The original input must remain attached and retain the widget; arbitrary replacement HTML, MVVM internals and multi-valued single-condition filters are not promised. Grid reads the widget value, parses the typed column, and destroys owned widgets/popups with the header/menu/Grid.

## Demo

Run npm run build, npm run demo, then open /demo/autocomplete.html. The separate demo is local only. Integration tests cover actual HTTP lookup and stale response against a mock server. This is functional string filter lookup, not all commercial FilterCell/FilterMenu APIs. No production database or physical device browser matrix is claimed.

Public reference:
- [Kendo UI Core](https://github.com/telerik/kendo-ui-core)
- [AutoComplete](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/autocomplete)
- [ComboBox](https://www.telerik.com/kendo-jquery-ui/documentation/api/ui/combobox)
- [Grid filter row public API](https://www.telerik.com/kendo-jquery-ui/documentation/api/javascript/ui/grid/configuration/columns.filterable.cell)
- [Grid filtering public overview](https://www.telerik.com/kendo-jquery-ui/documentation/controls/grid/filtering)
