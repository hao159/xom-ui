/// <reference types="jquery" />
import type { ThemeInput, ThemeState, ThemePresetInfo } from './theme.js';
export type { ThemeMode, ThemePreset, ThemePresetPreview, ThemePresetInfo, ThemeDensity, ThemeTokens, ThemeOptions, ThemeInput, ThemeState } from './theme.js';
export { setTheme, getTheme, resetTheme, getThemePresets } from './theme.js';
/**
 * Public Xóm UI types. Official Kendo UI Core widgets support additional public
 * options documented by Progress; these types cover the common options of the
 * six bundled widgets, the Core DataSource, and the authored Xóm Grid.
 * No commercial Grid or unsupported commercial widgets are declared here.
 */
export type ElementTarget = string | HTMLElement | JQuery;
export type Primitive = string | number | boolean | Date | null;
export type Field<T> = Extract<keyof T, string> | (string & {});
export type SortDirection = 'asc' | 'desc';
export type AggregateFunction = 'sum' | 'count' | 'average' | 'min' | 'max';
export interface AggregateDescriptor<T = unknown> { field: Field<T>; aggregate: AggregateFunction }
export interface SortDescriptor<T = unknown> { field: Field<T>; dir?: SortDirection; compare?: (a: T, b: T) => number }
export interface GroupDescriptor<T = unknown> extends SortDescriptor<T> { aggregates?: AggregateDescriptor<T>[] }
export interface FilterDescriptor<T = unknown> {
  field: Field<T>;
  operator: 'eq'|'neq'|'lt'|'lte'|'gt'|'gte'|'startswith'|'endswith'|'contains'|'doesnotcontain'|'isnull'|'isnotnull'|'isempty'|'isnotempty' | ((a: unknown,b: unknown)=>boolean);
  value?: unknown; ignoreCase?: boolean;
}
export interface CompositeFilter<T = unknown> { logic: 'and'|'or'; filters: Array<FilterDescriptor<T> | CompositeFilter<T>> }
export type Filter<T = unknown> = FilterDescriptor<T> | CompositeFilter<T>;
export interface ModelFields<T> {
  type?: 'string'|'number'|'boolean'|'date'|'object';
  defaultValue?: unknown;
  nullable?: boolean;
  editable?: boolean;
  validation?: { required?: boolean; min?: number; max?: number; pattern?: string; [rule:string]: unknown };
  parse?: (value: unknown) => unknown;
  from?: string;
}
export type Model<T> = T & {
  uid: string; id?: Primitive; dirty?: boolean; dirtyFields?: Record<string, boolean>;
  get(field: Field<T>): unknown;
  set(field: Field<T>, value: unknown): void;
  isNew(): boolean; editable(field: Field<T>): boolean;
  toJSON(): T;
};
export interface EventBase<S> { sender: S; preventDefault(): void; isDefaultPrevented(): boolean; }
export type EventHandler<S, E = object> = (this: S, event: EventBase<S> & E) => void;
export interface Observable<S> {
  bind(name: string, handler: EventHandler<S, any>): S;
  one(name: string, handler: EventHandler<S, any>): S;
  unbind(name?: string, handler?: EventHandler<S, any>): S;
  trigger(name: string, event?: object): boolean;
}
export interface TransportRequest {
  data: Record<string, unknown>;
  success: (response: unknown) => void;
  error: (xhr: unknown, status?: string, error?: unknown) => void;
}
export type TransportAction = string | JQueryAjaxSettings | ((request: TransportRequest) => void);
export interface Transport {
  read: TransportAction;
  create?: TransportAction;
  update?: TransportAction;
  destroy?: TransportAction;
  parameterMap?: (data: Record<string, unknown>, type: 'read'|'create'|'update'|'destroy') => unknown;
  [option: string]: unknown;
}
export interface DataSourceOptions<T = any> {
  data?: T[];
  transport?: Transport;
  schema?: {
    data?: string | ((response: any) => T[]);
    total?: string | ((response: any) => number);
    groups?: string | ((response: any) => GroupResult<T>[]);
    aggregates?: string | ((response: any) => AggregateResults);
    errors?: string | ((response: any) => unknown);
    parse?: (response: any) => unknown;
    model?: { id?: Field<T>; fields?: Partial<Record<Field<T>, ModelFields<T>>> };
    [option: string]: unknown;
  };
  page?: number; pageSize?: number;
  serverPaging?: boolean; serverFiltering?: boolean; serverSorting?: boolean;
  serverGrouping?: boolean; serverAggregates?: boolean;
  sort?: SortDescriptor<T> | SortDescriptor<T>[];
  filter?: Filter<T> | Filter<T>[];
  group?: GroupDescriptor<T> | GroupDescriptor<T>[];
  aggregate?: AggregateDescriptor<T>[];
  batch?: boolean; autoSync?: boolean;
  change?: EventHandler<DataSource<T>, { action?: string; items?: Model<T>[]; field?: Field<T> }>;
  error?: EventHandler<DataSource<T>, { xhr?: unknown; status?: string; errorThrown?: unknown }>;
  requestStart?: EventHandler<DataSource<T>, { type?: string }>;
  requestEnd?: EventHandler<DataSource<T>, { type?: string; response?: unknown }>;
  sync?: EventHandler<DataSource<T>>;
  [option: string]: unknown;
}
export interface GroupResult<T> { field: Field<T>; value: unknown; hasSubgroups: boolean; items: Model<T>[] | GroupResult<T>[]; aggregates: AggregateResults }
export type AggregateResults = Record<string, Partial<Record<AggregateFunction, number | Date | null>>>;
export interface DataSource<T = any> extends Observable<DataSource<T>> {
  options: DataSourceOptions<T>;
  data(): ArrayLike<Model<T>>; data(values: T[]): void;
  view(): ArrayLike<Model<T> | GroupResult<T>>;
  at(index: number): Model<T> | undefined;
  get(id: Primitive): Model<T> | undefined;
  getByUid(uid: string): Model<T> | undefined;
  indexOf(model: Model<T>): number;
  add(model: Partial<T>): Model<T>; insert(index: number, model: Partial<T>): Model<T>;
  remove(model: Model<T>): Model<T>;
  cancelChanges(model?: Model<T>): void; hasChanges(): boolean;
  total(): number; totalPages(): number;
  page(): number; page(page: number): void;
  pageSize(): number; pageSize(size: number): void;
  sort(): SortDescriptor<T>[]; sort(sort: SortDescriptor<T> | SortDescriptor<T>[]): void;
  filter(): CompositeFilter<T> | undefined; filter(filter: Filter<T> | Filter<T>[] | null): void;
  group(): GroupDescriptor<T>[]; group(groups: GroupDescriptor<T> | GroupDescriptor<T>[]): void;
  aggregate(): AggregateDescriptor<T>[]; aggregate(aggregates: AggregateDescriptor<T>[]): void;
  aggregates(): AggregateResults;
  query(options?: Partial<DataSourceOptions<T>>): JQueryPromise<unknown>;
  read(data?: Record<string, unknown>): JQueryPromise<unknown>;
  fetch(callback?: (this: DataSource<T>) => void): JQueryPromise<unknown>;
  sync(): JQueryPromise<unknown>;
}
export interface DataSourceConstructor {
  new <T = any>(options?: DataSourceOptions<T>): DataSource<T>;
  create<T = any>(options: DataSourceInput<T>): DataSource<T>;
}
export type DataSourceInput<T = any> = DataSource<T> | DataSourceOptions<T> | T[];
export interface Widget<S, O> extends Observable<S> {
  element: JQuery; wrapper: JQuery; options: O;
  enable(enable?: boolean): void;
  readonly(readonly?: boolean): void;
  destroy(): void;
}
export interface DateOptionsBase {
  value?: Date | string | null; min?: Date; max?: Date;
  format?: string; parseFormats?: string[]; culture?: string;
  start?: 'month'|'year'|'decade'|'century'; depth?: 'month'|'year'|'decade'|'century';
  dates?: Date[]; disableDates?: string[] | ((date: Date | null) => boolean);
  animation?: boolean | object; dateInput?: boolean; footer?: string | false;
  /** Strict manual display-format validation by default with bundled Core. Set false for legacy parseFormats input. */
  strictInput?: boolean;
  weekNumber?: boolean; calendarButton?: boolean;
  componentType?: 'classic'|'modern'; size?: 'small'|'medium'|'large'|'none';
  rounded?: string; fillMode?: string;
  month?: { content?: string | ((data: any) => string); empty?: string | ((data: any) => string) };
  messages?: Record<string, string>; enable?: boolean; readonly?: boolean;
  [option: string]: unknown;
}
export interface DatePickerOptions extends DateOptionsBase {
  change?: EventHandler<DatePicker>; open?: EventHandler<DatePicker>; close?: EventHandler<DatePicker>;
}
export interface DatePicker extends Widget<DatePicker,DatePickerOptions> {
  value(): Date | null; value(value: Date | string | null): void;
  min(): Date; min(value: Date): void;
  max(): Date; max(value: Date): void;
  open(): void; close(): void;
  setOptions(options: DatePickerOptions): void;
}
export interface DateTimePickerOptions extends DateOptionsBase {
  interval?: number; timeFormat?: string;
  change?: EventHandler<DateTimePicker>;
  open?: EventHandler<DateTimePicker,{ view: 'date'|'time' }>;
  close?: EventHandler<DateTimePicker,{ view: 'date'|'time' }>;
}
export interface DateTimePicker extends Widget<DateTimePicker,DateTimePickerOptions> {
  value(): Date | null; value(value: Date | string | null): void;
  min(): Date; min(value: Date): void;
  max(): Date; max(value: Date): void;
  open(view?: 'date'|'time'): void; close(view?: 'date'|'time'): void; toggle(view?: 'date'|'time'): void;
  setOptions(options: DateTimePickerOptions): void;
}
export type WidgetTemplate<T> = string | ((data: T) => string);
export type EmptyStateKind = 'empty'|'no-results'|'no-permission'|'error'|'loading'|'idle'|'unavailable';
export type EmptyStateIcon = 'box'|'search'|'shield'|'alert'|'clock'|'document';
export interface EmptyStateAction {
  label: string;
  onClick(context:{ event: MouseEvent; kind: EmptyStateKind; element: HTMLDivElement }): void;
}
export interface EmptyStatePresentation {
  title?: string; description?: string | false; icon?: EmptyStateIcon | false; locale?: string;
}
export interface EmptyStateOptions extends EmptyStatePresentation {
  kind?: EmptyStateKind; action?: EmptyStateAction; compact?: boolean; announce?: boolean;
}
export interface PickerEmptyStateOptions extends EmptyStatePresentation {
  states?: Partial<Record<EmptyStateKind,EmptyStatePresentation>>;
}
export interface GridEmptyStateTemplateContext<T=any> { sender:Grid<T>; kind:EmptyStateKind }
export interface GridEmptyStateOptions<T=any> extends EmptyStateOptions {
  template?: string | ((context:GridEmptyStateTemplateContext<T>)=>string|Node);
  states?: Partial<Record<EmptyStateKind,EmptyStateOptions & { template?: string | ((context:GridEmptyStateTemplateContext<T>)=>string|Node) }>>;
}
export interface ListOptions<T = any> {
  dataSource?: DataSourceInput<T>; dataTextField?: Field<T>; dataValueField?: Field<T>;
  autoBind?: boolean; valuePrimitive?: boolean; filter?: 'none'|'startswith'|'endswith'|'contains'; ignoreCase?: boolean;
  minLength?: number; delay?: number; height?: number; autoWidth?: boolean;
  template?: WidgetTemplate<T>; headerTemplate?: WidgetTemplate<any>; footerTemplate?: WidgetTemplate<any>;
  noDataTemplate?: WidgetTemplate<any> | boolean;
  /** Only create* picker helpers and withPickerEmptyState consume this option. Native Core plugins require the explicit helper. */
  emptyState?: boolean | PickerEmptyStateOptions;
  groupTemplate?: WidgetTemplate<any>; fixedGroupTemplate?: WidgetTemplate<any>;
  virtual?: boolean | { itemHeight?: number; valueMapper?: (options: {value: unknown; success: (value: unknown)=>void})=>void; mapValueTo?: 'index'|'dataItem' };
  popup?: object; animation?: boolean | object; messages?: Record<string,string>;
  enabled?: boolean; readonly?: boolean; size?: string; rounded?: string; fillMode?: string;
  [option: string]: unknown;
}
export interface DropDownListOptions<T = any> extends ListOptions<T> {
  value?: Primitive; text?: string; index?: number; optionLabel?: string | T;
  optionLabelTemplate?: WidgetTemplate<T>;
  valueTemplate?: WidgetTemplate<T>;
  cascadeFrom?: string; cascadeFromField?: Field<T>; cascadeFromParentField?: string;
  change?: EventHandler<DropDownList<T>>;
  select?: EventHandler<DropDownList<T>,{ item: JQuery; dataItem: Model<T> }>;
  cascade?: EventHandler<DropDownList<T>>;
  filtering?: EventHandler<DropDownList<T>,{ filter: FilterDescriptor<T> }>;
  dataBound?: EventHandler<DropDownList<T>>;
  open?: EventHandler<DropDownList<T>>; close?: EventHandler<DropDownList<T>>;
}
export interface DropDownList<T = any> extends Widget<DropDownList<T>,DropDownListOptions<T>> {
  dataSource: DataSource<T>; input?: JQuery; list: JQuery; ul: JQuery;
  value(): string; value(value: Primitive): void;
  text(): string; text(text: string): void;
  select(): number; select(index: number | JQuery | ((item: Model<T>) => boolean)): void;
  dataItem(index?: number | JQuery): Model<T> | undefined;
  search(text: string): void; open(): void; close(): void; toggle(toggle?: boolean): void;
  refresh(): void; items(): JQuery; setDataSource(source: DataSource<T>): void;
  setOptions(options: DropDownListOptions<T>): void;
  focus(): void;
}
export interface MultiSelectOptions<T = any> extends ListOptions<T> {
  value?: Array<Primitive | T>; maxSelectedItems?: number; placeholder?: string; autoClose?: boolean;
  tagMode?: 'single'|'multiple'; tagTemplate?: WidgetTemplate<any>; clearButton?: boolean;
  downArrow?: boolean; enforceMinLength?: boolean;
  change?: EventHandler<MultiSelect<T>>;
  select?: EventHandler<MultiSelect<T>,{ item: JQuery; dataItem: Model<T> }>;
  deselect?: EventHandler<MultiSelect<T>,{ item: JQuery; dataItem: Model<T> }>;
  filtering?: EventHandler<MultiSelect<T>,{ filter: FilterDescriptor<T> }>;
  dataBound?: EventHandler<MultiSelect<T>>;
  open?: EventHandler<MultiSelect<T>>; close?: EventHandler<MultiSelect<T>>;
}
export interface MultiSelect<T = any> extends Widget<MultiSelect<T>,MultiSelectOptions<T>> {
  dataSource: DataSource<T>; input: JQuery; list: JQuery; ul: JQuery;
  value(): Array<string | number>; value(values: Array<Primitive | T>): void;
  dataItems(): Model<T>[]; search(text: string): void;
  open(): void; close(): void; toggle(toggle?: boolean): void;
  refresh(): void; items(): JQuery; setDataSource(source: DataSource<T>): void;
  setOptions(options: MultiSelectOptions<T>): void; focus(): void;
}
export interface AutoCompleteOptions<T = any> extends ListOptions<T> {
  value?: string; placeholder?: string; suggest?: boolean; highlightFirst?: boolean;
  clearButton?: boolean; enforceMinLength?: boolean; separator?: string|string[];
  change?: EventHandler<AutoComplete<T>>;
  select?: EventHandler<AutoComplete<T>,{ item: JQuery; dataItem: Model<T> }>;
  filtering?: EventHandler<AutoComplete<T>,{ filter: FilterDescriptor<T> }>;
  dataBound?: EventHandler<AutoComplete<T>>;
  open?: EventHandler<AutoComplete<T>>; close?: EventHandler<AutoComplete<T>>;
}
export interface AutoComplete<T = any> extends Widget<AutoComplete<T>,AutoCompleteOptions<T>> {
  dataSource: DataSource<T>; list: JQuery; ul: JQuery;
  value(): string; value(value: string): void;
  search(text?: string): void; suggest(text: string): void;
  close(): void; refresh(): void; select(item: JQuery): void;
  setDataSource(source: DataSource<T>): void;
  setOptions(options: AutoCompleteOptions<T>): void;
}
export interface ComboBoxOptions<T = any> extends ListOptions<T> {
  value?: Primitive; text?: string; index?: number; placeholder?: string; suggest?: boolean;
  clearButton?: boolean; enforceMinLength?: boolean; highlightFirst?: boolean;
  cascadeFrom?: string; cascadeFromField?: Field<T>; cascadeFromParentField?: string;
  change?: EventHandler<ComboBox<T>>;
  select?: EventHandler<ComboBox<T>,{ item: JQuery; dataItem: Model<T> }>;
  filtering?: EventHandler<ComboBox<T>,{ filter: FilterDescriptor<T> }>;
  dataBound?: EventHandler<ComboBox<T>>;
  open?: EventHandler<ComboBox<T>>; close?: EventHandler<ComboBox<T>>;
}
export interface ComboBox<T = any> extends Widget<ComboBox<T>,ComboBoxOptions<T>> {
  dataSource: DataSource<T>; input: JQuery; list: JQuery; ul: JQuery;
  value(): string; value(value: Primitive): void; text(): string; text(text: string): void;
  select(): number; select(index: number | JQuery | ((item: Model<T>)=>boolean)): void;
  dataItem(index?: number | JQuery): Model<T> | undefined;
  search(text?: string): void; open(): void; close(): void; toggle(toggle?: boolean): void;
  refresh(): void; items(): JQuery; setDataSource(source: DataSource<T>): void;
  setOptions(options: ComboBoxOptions<T>): void; focus(): void;
}
export interface AutoCompleteConstructor { new <T = any>(element: ElementTarget, options?: AutoCompleteOptions<T>): AutoComplete<T> }
export interface ComboBoxConstructor { new <T = any>(element: ElementTarget, options?: ComboBoxOptions<T>): ComboBox<T> }
export interface WidgetConstructor<W,O> { new (element: ElementTarget, options?: O): W; }
export interface DropDownListConstructor { new <T = any>(element: ElementTarget, options?: DropDownListOptions<T>): DropDownList<T> }
export interface MultiSelectConstructor { new <T = any>(element: ElementTarget, options?: MultiSelectOptions<T>): MultiSelect<T> }

export type TemplateOutput = string | number | boolean | HTMLElement | SVGElement | JQuery | null | undefined;
export type GridTemplate<T> = string | ((data: T) => TemplateOutput);
/** Original icons are decorative by default; pass a label for independent images. */
export type XomIconName =
  | 'chevron-left' | 'chevron-right' | 'chevron-up' | 'chevron-down' | 'chevrons-up-down'
  | 'first-page' | 'last-page' | 'arrow-left' | 'arrow-right' | 'arrow-up' | 'arrow-down'
  | 'sort-asc' | 'sort-desc' | 'sort-clear' | 'search' | 'filter' | 'filter-clear'
  | 'more-vertical' | 'more-horizontal' | 'columns' | 'group' | 'lock' | 'unlock'
  | 'plus' | 'minus' | 'check' | 'x' | 'x-circle' | 'square' | 'check-square' | 'minus-square'
  | 'edit' | 'trash' | 'save' | 'refresh' | 'undo' | 'download'
  | 'file-excel' | 'file-pdf' | 'file-csv' | 'calendar' | 'clock'
  | 'alert-circle' | 'info' | 'warning' | 'loader' | 'sun' | 'moon' | 'monitor'
  | 'copy' | 'external-link' | 'settings';
export interface XomIconOptions {
  document?: Document; size?: number; label?: string; className?: string;
  /** Mirror horizontal direction icons when their computed direction is RTL. */
  directional?: boolean;
}
export const iconNames: readonly XomIconName[];
export function hasIcon(name: unknown): name is XomIconName;
export function createIcon(name: XomIconName, options?: XomIconOptions): SVGSVGElement;
/** Apply scoped original icon artwork to supported official Core control classes. */
export function applyCoreIcons(enabled?: boolean): boolean;
export interface InstallOptions {
  culture?: string; theme?: ThemeInput;
  /** Override only six supported Core widgets and their popup helpers. Default true for packaged Core, false for existing external Core. */
  coreIcons?: boolean;
  /** Guard plain-text date entry. Defaults to true only for bundled Core. */
  strictDateInput?: boolean;
}
export interface GridCommand<T> {
  name: string; text?: string | { edit?:string; update?:string; cancel?:string };
  click?: (this: Grid<T>, e: Event & { sender?: Grid<T> }) => void;
  visible?: (model: Model<T>) => boolean;
  className?: string;
  iconClass?: string; icon?: XomIconName | false; iconOnly?: boolean;
}
export interface GridEditorOptions<T> { field: Field<T>; model: Model<T>; format?: string; values?: Array<{text:string;value:Primitive}>; /** Set Core popup.appendTo to this modal container for custom popup controls. */ popupContainer?: HTMLElement|null }
export interface FilterSuggestionOptions<T = any> {
  /** A dedicated source (not the grid DataSource); remote requires serverFiltering:true. */
  dataSource?: DataSourceInput<any>; dataTextField?: string;
  suggestionOperator?: 'startswith'|'contains'|'endswith';
  minLength?: number; delay?: number; autoWidth?: boolean; inputWidth?: number;
  ignoreCase?: boolean; maxSuggestions?: number; requestTimeout?: number; maxTermLength?: number;
}
export interface FilterCellOptions<T = any> extends FilterSuggestionOptions<T> {
  enabled?: boolean; operator?: string; showOperators?: boolean; autocomplete?: boolean; dateFormat?: string;
  /** Plain string/number row-filter delay (ms, default 300). false restores explicit change/Enter. */
  debounce?: number | false;
  template?: (args:{element:JQuery;dataSource:DataSource<any>})=>void;
}
export interface ColumnFilterOptions<T = any> {
  multi?: boolean; search?: boolean; checkAll?: boolean; dataSource?: DataSourceInput<T>;
  cell?: FilterCellOptions<T>;
  /** Optional display format for Core date filters; defaults to column/culture date format. */
  dateFormat?: string;
  autocomplete?: false | FilterSuggestionOptions<T>; ignoreCase?: boolean;
  ui?: 'autocomplete' | ((element: JQuery) => void);
  [option:string]:unknown;
}
export interface GridColumn<T = any> {
  field?: Field<T>; title?: string; width?: number | string; minResizableWidth?: number | string; maxResizableWidth?: number | string;
  hidden?: boolean; locked?: boolean; lockable?: boolean; menu?: boolean; sortable?: boolean; filterable?: boolean | ColumnFilterOptions<T>;
  groupable?: boolean; resizable?: boolean; reorderable?: boolean; selectable?: boolean;
  encoded?: boolean; format?: string; template?: GridTemplate<Model<T>>;
  headerTemplate?: string | ((column: GridColumn<T>)=>TemplateOutput);
  footerTemplate?: GridTemplate<any>; groupHeaderTemplate?: GridTemplate<any>; groupHeaderColumnTemplate?: GridTemplate<any>; groupFooterTemplate?: GridTemplate<any>;
  aggregates?: AggregateFunction[];
  attributes?: Record<string, unknown> | ((row: Model<T>)=>Record<string,unknown>);
  headerAttributes?: Record<string, unknown>; footerAttributes?: Record<string, unknown>;
  columns?: Array<GridColumn<T>|Field<T>>;
  command?: string | GridCommand<T> | Array<string|GridCommand<T>>;
  editable?: boolean | ((model: Model<T>) => boolean);
  editor?: (container: JQuery, options: GridEditorOptions<T>) => void;
  /** Options for a Grid-owned Core editor; custom editor callbacks take precedence. */
  editorOptions?: { widget?: 'date'|'datetime'; format?: string; culture?: string; timeFormat?: string; filter?: 'none'|'startswith'|'endswith'|'contains'; [option:string]:unknown };
  values?: Array<{ text: string; value: Primitive }>;
  exportable?: boolean | { excel?: boolean; pdf?: boolean };
}
export type ColumnRef<T = any> = number | Field<T> | GridColumn<T>;
export interface GridPageable { refresh?: boolean; pageSize?: number; pageSizes?: boolean | Array<number|'all'>; buttonCount?: number; input?: boolean; numeric?: boolean; previousNext?: boolean; info?: boolean; messages?: Record<string,string> }
export interface GridSearch { fields?: Array<Field<any>|{name:string;operator?:string}>; delay?: number }
export type GridToolbar<T> = string | Array<string | GridCommand<T>>;
export type GridEditMode = 'inline'|'popup'|'incell';
export interface GridEditable { mode?: GridEditMode; create?: boolean; update?: boolean; destroy?: boolean; confirmation?: boolean|string }
export interface GridExcelOptions {
  fileName?: string; allPages?: boolean; filterable?: boolean; includeHidden?: boolean; selectedOnly?: boolean;
  sheetName?: string; freezeHeader?: boolean; title?: string;
  [option: string]: unknown;
}
export interface GridPdfOptions {
  fileName?: string; allPages?: boolean; paperSize?: string;
  landscape?: boolean; title?: string; repeatHeaders?: boolean;
  margin?: number | string | { top?: number|string; left?: number|string; right?: number|string; bottom?: number|string };
  includeHidden?: boolean; selectedOnly?: boolean;
  [option: string]: unknown;
}
export interface GridCsvOptions { fileName?: string; allPages?: boolean; selectedOnly?: boolean; includeHidden?: boolean; delimiter?: string; [option:string]:unknown; }
/** Fixed-height window over rows already loaded in the current DataSource. */
export interface GridLocalVirtualOptions {
  remote?: false; rowHeight?: number; overscan?: number;
}
/** Explicit, read-only server range virtualization. See docs/release-0.2.0.md. */
export interface GridRemoteVirtualOptions {
  remote: true;
  /** Omit or false for the ordinary flat range protocol. */
  grouped?: false;
  /** Fixed pixels per rendered row (24–100, default 36). */
  rowHeight?: number;
  /** Extra rows on each side of the viewport (0–50, default 8). */
  overscan?: number;
  /** Retained range pages (2–32, default 8). */
  cachePages?: number;
  /** Concurrent virtual range requests (1–4, default 2); primary DataSource may read separately. */
  maxConcurrent?: number;
  /** Total cap, at most floor(12,000,000 / rowHeight); default min(500,000, cap). */
  maxRows?: number;
  /** Timeout in milliseconds (1,000–60,000, default 15,000). */
  requestTimeout?: number;
  /** Fallback page size (20–500) when Grid constructs a DataSource without pageSize. */
  pageSize?: number;
  /** Response metadata field echoing requested offset (default 'skip'). */
  offsetField?: string;
  /** Response metadata field echoing requested page size (default 'take'). */
  takeField?: string;
  /** Numeric total metadata field (default schema.total). */
  totalField?: string;
  /** Optional string/number response revision; changing tokens invalidate the window. */
  snapshotField?: string;
}
export type GridGroupPath<T = any> = Array<{field: Field<T>; value: string | number | boolean | null}>;
/** JSON aggregate values. Dates in min/max travel as ISO strings. */
export type GridGroupedAggregateWire = Record<string, Partial<Record<AggregateFunction, number | string | null>>>;
export interface GridGroupedRemoteRequest<T = any> {
  skip: number; take: number; page: number; pageSize: number;
  sort: SortDescriptor<T>[]; filter: Filter<T> | null; group: GroupDescriptor<T>[];
  aggregate: AggregateDescriptor<T>[]; expandedGroups: GridGroupPath<T>[];
  includeFooters: boolean; requestId: string; revision?: string;
}
export type GridGroupedRemoteEntry<T = any> =
  | {kind: 'group' | 'footer'; path: GridGroupPath<T>; count: number; aggregates: GridGroupedAggregateWire}
  | {kind: 'record'; path: GridGroupPath<T>; data: T};
export interface GridGroupedRemoteResponse<T = any> {
  skip: number; take: number; requestId: string;
  /** Visible logical slots, including group headings and subtotals. */
  total: number;
  /** All matching underlying records, independent of group expansion. */
  recordTotal: number;
  revision: string; aggregates: GridGroupedAggregateWire;
  rows: GridGroupedRemoteEntry<T>[];
}
export interface GridGroupedReadEndpoint {
  url: string; headers?: Record<string,string>;
  beforeSend?: JQueryAjaxSettings['beforeSend']; xhrFields?: JQueryAjaxSettings['xhrFields'];
}
/** Explicit logical-row endpoint, not Kendo's native groupPaging protocol. */
export interface GridGroupedRemoteVirtualOptions<T = any> extends Omit<GridRemoteVirtualOptions,'grouped'|'offsetField'|'takeField'|'totalField'|'snapshotField'> {
  grouped: true;
  groupedRead: string | GridGroupedReadEndpoint | ((request: GridGroupedRemoteRequest<T>, signal: AbortSignal) => GridGroupedRemoteResponse<T> | Promise<GridGroupedRemoteResponse<T>>);
  /** Maximum expanded path count (1–1024; default 256). */
  maxExpandedGroups?: number;
}
export interface GridScrollableOptions<T = any> {
  virtual?: boolean | 'rows' | GridLocalVirtualOptions | GridRemoteVirtualOptions | GridGroupedRemoteVirtualOptions<T>;
  rowHeight?: number;
  overscan?: number;
}
/** Diagnostics for the explicit remote range; inactive or invalid states may not have a page size. */
export interface GridRemoteVirtualState {
  enabled: true;
  grouped?: false;
  active: boolean;
  total: number | null;
  pageSize?: number;
  page: number;
  firstIndex: number;
  /** Inclusive overscanned start and exclusive end, null before a load or on error. */
  start: number | null;
  end: number | null;
  cachedPages: number;
  cachedRows: number;
  inFlight: number;
  generation: number;
  error: string | null;
}
export interface GridGroupedRemoteVirtualState extends Omit<GridRemoteVirtualState,'grouped'> {
  grouped: true;
  recordTotal: number | null;
  expandedGroups: number;
  cachedRecords: number;
}
export type GridVirtualState = {enabled:false} | GridRemoteVirtualState | GridGroupedRemoteVirtualState;
export interface GridResizable {
  columns?: boolean;
  /** Manual row sizes, ordinary/non-virtual Grid only. */
  rows?: boolean;
  minRowHeight?: number;
  maxRowHeight?: number;
  /** Maximum rendered data cells per column inspected for auto-fit (default 1000, max 5000). */
  autoFitSampleRows?: number;
}
export type GridRowRef = ElementTarget | number;
export interface GridState<T = any> {
  searchValue?: string;
  baseFilter?: Filter<T> | null;
  searchDescriptor?: Filter<T> | null;
  /** Zero-based remote row index restored with getOptions()/setOptions(). */
  virtualIndex?: number;
  /** Restores expanded paths only when the saved query matches. */
  virtualExpansion?: {queryKey: string | null; paths: GridGroupPath<T>[]};
  /** Explicit column widths preserved after the first deliberate resize. */
  columnLayout?: 'fixed';
  detailColumnWidth?: number;
  /** Manually sized rows with an explicit stable schema.model.id. */
  rowHeights?: Array<{id: string | number; height: number}>;
}
export interface GridEvent<T> extends EventBase<Grid<T>> {
  model?: Model<T>; column?: GridColumn<T>; field?: Field<T>;
  data?: Model<T>[]; row?: JQuery; container?: JQuery; masterRow?: JQuery; detailRow?: JQuery; detailCell?: JQuery;
  values?: Partial<T>; sort?: SortDescriptor<T>[]; filter?: Filter<T>; group?: GroupDescriptor<T>[];
  /** Present on remote virtual dataBound events. */
  virtual?: GridRemoteVirtualState | GridGroupedRemoteVirtualState;
  page?: number; oldWidth?: number; newWidth?: number; oldIndex?: number; newIndex?: number; type?: string;
  rows?: JQuery; oldHeight?: number; newHeight?: number; oldHeights?: number[];
  [detail: string]: unknown;
}
export type GridEventHandler<T> = (this: Grid<T>, e: GridEvent<T>) => void;
export interface GridGroupToggleEvent<T> extends EventBase<Grid<T>> {
  group: string;
  path?: GridGroupPath<T>;
  count?: number;
  aggregates?: GridGroupedAggregateWire;
}
export type GridOptions<T = any> = {
  dataSource?: DataSourceInput<T>; autoBind?: boolean;
  columns?: Array<Field<T> | GridColumn<T>>; height?: number | string; width?: number | string;
  pageable?: boolean | GridPageable;
  sortable?: boolean | { mode?: 'single'|'multiple'|'mixed'; allowUnsort?: boolean; showIndexes?: boolean };
  filterable?: boolean | { mode?: 'row'|'menu'|'menu, row'; extra?: boolean; operators?: object; messages?: Record<string,string>; autocomplete?: false | FilterSuggestionOptions<T>; ignoreCase?: boolean; rowDebounce?: number | false };
  filterMaxSuggestions?: number;
  groupable?: boolean | object; columnMenu?: boolean | object; resizable?: boolean | GridResizable; reorderable?: boolean;
  scrollable?: boolean | GridScrollableOptions<T>;
  selectable?: boolean | 'row' | 'cell' | 'multiple,row' | 'multiple,cell';
  persistSelection?: boolean; navigatable?: boolean; editable?: boolean | GridEditMode | GridEditable;
  gridState?: GridState<T>;
  /** Confirmed empty-result appearance. false hides only actual zero results, never pending or failed reads. */
  noRecords?: boolean | GridEmptyStateOptions<T>;
  groupExpand?: EventHandler<Grid<T>,GridGroupToggleEvent<T>>;
  groupCollapse?: EventHandler<Grid<T>,GridGroupToggleEvent<T>>;
  toolbar?: GridToolbar<T>; search?: GridSearch; messages?: Record<string, string>;
  excel?: GridExcelOptions; pdf?: GridPdfOptions; csv?: GridCsvOptions; exportMaxRows?: number;
  detailTemplate?: GridTemplate<Model<T>>;
  rowClass?: string | ((data: Model<T>)=>string);
  allowUnsafeHtml?: boolean; ariaLabel?: string; size?: 'small'|'medium'|'large';
} & Partial<Record<'dataBinding'|'dataBound'|'changing'|'change'|'sort'|'filter'|'group'|'page'|'columnShow'|'columnHide'|'columnLock'|'columnUnlock'|'columnResize'|'rowResize'|'columnReorder'|'detailInit'|'detailExpand'|'detailCollapse'|'beforeEdit'|'edit'|'save'|'cancel'|'remove'|'saveChanges'|'cellClose'|'excelExport'|'pdfExport'|'csvExport'|'filterSuggestionError'|'error', GridEventHandler<T>>>;
export class Grid<T = any> {
  constructor(element: ElementTarget, options?: GridOptions<T>, runtime?: { $?: JQueryStatic; kendo?: KendoCore });
  element: JQuery; wrapper: JQuery; table: JQuery; thead: JQuery; tbody: JQuery; content: JQuery; pager: JQuery; toolbar: JQuery;
  options: GridOptions<T>; dataSource: DataSource<T>; columns: GridColumn<T>[];
  bind(name: string, fn: GridEventHandler<T>): this; one(name:string,fn:GridEventHandler<T>): this;
  unbind(name?: string,fn?:GridEventHandler<T>): this; trigger(name:string,data?:object): boolean;
  refresh(): void; dataItem(row: ElementTarget | number): Model<T> | undefined; items(): JQuery<HTMLTableRowElement>;
  select(): JQuery; select(value: ElementTarget | Iterable<Element>): JQuery;
  clearSelection(): void; selectedKeyNames(): Primitive[]; getSelectedData(): Model<T>[]; cellIndex(cell: ElementTarget): number; scrollToItem(id: Primitive): boolean;
  /** Inspect the remote range; {enabled:false} for regular/local-window Grids. */
  virtualState(): GridVirtualState;
  /** Full validated global aggregates in grouped remote mode; null before load/on errors/other modes. */
  virtualAggregates(): AggregateResults | null;
  /** Zero-based row index (logical slot in grouped mode). True means jump accepted while loading may still be pending. */
  scrollToIndex(index: number): boolean;
  current(): JQuery; current(cell: ElementTarget): void;
  collapseGroup(row: ElementTarget): void; expandGroup(row: ElementTarget): void;
  resizeColumn(column: ColumnRef<T>, width:number):boolean; autoFitColumn(column?: ColumnRef<T>):boolean; autoFitColumns(columns?: ColumnRef<T>[]):boolean;
  resizeRow(row: GridRowRef, height: number): boolean;
  resizeRows(rows: GridRowRef[] | JQuery, height: number): boolean;
  autoFitRow(row?: GridRowRef): boolean;
  autoFitRows(rows?: GridRowRef[] | JQuery): boolean;
  resetRowHeight(row?: GridRowRef): boolean;
  reorderColumn(dest:number,column:ColumnRef<T>):void;
  hideColumn(column:ColumnRef<T>|ColumnRef<T>[]):void; showColumn(column:ColumnRef<T>|ColumnRef<T>[]):void;
  lockColumn(column:ColumnRef<T>):void; unlockColumn(column:ColumnRef<T>):void;
  expandRow(row:ElementTarget):void; collapseRow(row:ElementTarget):void;
  editRow(row:ElementTarget):void; editCell(cell:ElementTarget):void; addRow():void;
  saveRow():Promise<boolean>; cancelRow(options?:{silent?:boolean}):boolean; closeCell(cancel?:boolean):boolean|Promise<boolean>;
  removeRow(row:ElementTarget,options?:{confirm?:boolean}):Promise<boolean>;
  saveChanges():Promise<boolean>; cancelChanges():void;
  setDataSource(source:DataSourceInput<T>,state?:GridOptions<T>['gridState']):void; setOptions(options:GridOptions<T>):void; getOptions():GridOptions<T>;
  resize():void; saveAsExcel():Promise<unknown>; saveAsPDF():Promise<unknown>; saveAsCSV():Promise<Uint8Array|null>; destroy():void;
}
export interface Culture { name: string; [part: string]: unknown }
export interface KendoCore {
  version: string; jQuery?: JQueryStatic;
  data: { DataSource: DataSourceConstructor; [name: string]: unknown };
  ui: { DatePicker: WidgetConstructor<DatePicker,DatePickerOptions>; DateTimePicker: WidgetConstructor<DateTimePicker,DateTimePickerOptions>; DropDownList: DropDownListConstructor; MultiSelect: MultiSelectConstructor; AutoComplete: AutoCompleteConstructor; ComboBox: ComboBoxConstructor; [widget:string]: unknown };
  cultures: Record<string,Culture>;
  culture(): Culture; culture(name: string): void;
  toString(value: unknown, format: string, culture?: string | Culture): string;
  parseDate(value: string, formats?: string|string[], culture?: string|Culture): Date|null;
  parseFloat(value: string, culture?: string|Culture): number|null;
  htmlEncode(value: string): string;
  destroy(element: ElementTarget): void;
  bind(element: ElementTarget, viewModel: unknown):void; unbind(element:ElementTarget):void;
  observable<T extends object>(object: T): Model<T>;
}
export interface Runtime {
  readonly version: string; readonly coreVersion: string;
  readonly $: JQueryStatic; readonly kendo: KendoCore;
  readonly Grid: typeof Grid; readonly DataSource: DataSourceConstructor;
  readonly DatePicker: WidgetConstructor<DatePicker,DatePickerOptions>;
  readonly DateTimePicker: WidgetConstructor<DateTimePicker,DateTimePickerOptions>;
  readonly DropDownList: DropDownListConstructor;
  readonly MultiSelect: MultiSelectConstructor;
  createEmptyState: typeof createEmptyState; renderEmptyState: typeof renderEmptyState;
  emptyStateTemplate: typeof emptyStateTemplate; withPickerEmptyState: typeof withPickerEmptyState;
  setTheme(theme: ThemeInput): ThemeState;
  getTheme(): ThemeState | null;
  resetTheme(): ThemeState | null;
  getThemePresets(): readonly Readonly<ThemePresetInfo>[];
  readonly AutoComplete: AutoCompleteConstructor; readonly ComboBox: ComboBoxConstructor;
  readonly iconNames: typeof iconNames;
  hasIcon: typeof hasIcon; createIcon: typeof createIcon; applyCoreIcons: typeof applyCoreIcons;
}
export const version: string;
export const coreVersion: string;
/** Live bindings become defined when install() resolves; use the returned Runtime for non-optional values. */
export let $: JQueryStatic | undefined;
export let kendo: KendoCore | undefined;
export let DataSource: DataSourceConstructor | undefined;
export let DatePicker: WidgetConstructor<DatePicker,DatePickerOptions> | undefined;
export let DateTimePicker: WidgetConstructor<DateTimePicker,DateTimePickerOptions> | undefined;
export let DropDownList: DropDownListConstructor | undefined;
export let MultiSelect: MultiSelectConstructor | undefined;
export let AutoComplete: AutoCompleteConstructor | undefined;
export let ComboBox: ComboBoxConstructor | undefined;
export function install(jquery?: JQueryStatic, options?: InstallOptions): Promise<Runtime>;
export function getRuntime(): Runtime;
export function setCulture(culture: string): Culture;
export function createEmptyState(options?: EmptyStateOptions, document?: Document): HTMLDivElement;
export function renderEmptyState(target: ElementTarget, options?: EmptyStateOptions): HTMLDivElement;
export function emptyStateTemplate(options?: EmptyStateOptions, document?: Document): (data?: unknown)=>string;
export function withPickerEmptyState<O extends ListOptions<any>>(options?: O, presentation?: boolean|PickerEmptyStateOptions): O & {noDataTemplate?: WidgetTemplate<any>|boolean};
export function createGrid<T = any>(element: ElementTarget, options?: GridOptions<T>): Grid<T>;
export function createDatePicker(element: ElementTarget, options?: DatePickerOptions): DatePicker;
export function createDateTimePicker(element: ElementTarget, options?: DateTimePickerOptions): DateTimePicker;
export function createDropDownList<T = any>(element: ElementTarget, options?: DropDownListOptions<T>): DropDownList<T>;
export function createMultiSelect<T = any>(element: ElementTarget, options?: MultiSelectOptions<T>): MultiSelect<T>;
export function createAutoComplete<T = any>(element: ElementTarget, options?: AutoCompleteOptions<T>): AutoComplete<T>;
export function createComboBox<T = any>(element: ElementTarget, options?: ComboBoxOptions<T>): ComboBox<T>;
export function createDataSource<T = any>(options?: DataSourceOptions<T>): DataSource<T>;

declare global {
  interface JQuery<TElement = HTMLElement> {
    xomEmptyState(options?: EmptyStateOptions): this;
    xomGrid<T = any>(options?: GridOptions<T>): this;
    xomGrid(method: string, ...args: unknown[]): any;
    /** Alias only if the commercial plugin is absent. */
    kendoGrid<T = any>(options?: GridOptions<T>): this;
    kendoGrid(method: string, ...args: unknown[]): any;
    kendoDatePicker(options?: DatePickerOptions): this;
    kendoDateTimePicker(options?: DateTimePickerOptions): this;
    kendoDropDownList<T = any>(options?: DropDownListOptions<T>): this;
    kendoMultiSelect<T = any>(options?: MultiSelectOptions<T>): this;
    kendoAutoComplete<T = any>(options?: AutoCompleteOptions<T>): this;
    kendoComboBox<T = any>(options?: ComboBoxOptions<T>): this;
    data(key: 'xomGrid'): Grid<any> | undefined;
    data(key: 'kendoDatePicker'): DatePicker | undefined;
    data(key: 'kendoDateTimePicker'): DateTimePicker | undefined;
    data(key: 'kendoDropDownList'): DropDownList<any> | undefined;
    data(key: 'kendoMultiSelect'): MultiSelect<any> | undefined;
    data(key: 'kendoAutoComplete'): AutoComplete<any> | undefined;
    data(key: 'kendoComboBox'): ComboBox<any> | undefined;
  }
  interface Window {
    XomUI?: Runtime & {
      getRuntime: typeof getRuntime; setCulture: typeof setCulture;
      install(jquery?: JQueryStatic, options?: InstallOptions): Runtime;
      createGrid: typeof createGrid; createDataSource: typeof createDataSource;
      createDatePicker: typeof createDatePicker; createDateTimePicker: typeof createDateTimePicker;
      createDropDownList: typeof createDropDownList; createMultiSelect: typeof createMultiSelect;
      createAutoComplete: typeof createAutoComplete; createComboBox: typeof createComboBox;
    };
  }
}
