# DataSource locale-aware accent filtering

```ts
const ds = new DataSource({
  data: [{id:1,name:'Nguyễn Văn Hảo'},{id:2,name:'Đà Nẵng'}],
  accentFoldingFiltering: 'vi-VN'
});
await ds.filter({field:'name',operator:'contains',value:'nguyen'});
```

Opt-in locale, validated and canonicalized with Intl. Locale-specific search collation: Vietnamese Nguyễn/Nguyen, Đà Nẵng/Da Nang; Turkish I/ı versus İ/i; Spanish ñ remains distinct from n; French canonical composed/decomposed accents. Equality and negation use the collator. Contains/starts/ends compare canonical base-letter plus combining-mark units (no multi-unit ligature expansion). `ignoreCase:false` preserves case for text matching. Exact typed identity criteria (`strictType:true,ignoreCase:false` equality/inequality, used by distinct selection) do not fold. Sorting, record content, grouping keys and nontext comparisons are unchanged.

Local filtering, independent reads, Grid search/inline/menu, distinct search/counts, virtual totals, export and local Choice DataSource search use the same locale. No server payload change: providing this option with remote read/transport rejects before any request; implement collation in the server's provider separately. Default matching unchanged. Numeric/boolean/date values are not accent-folded.

Demo: `npm run demo` → `/demo/accent-filter.html`. Static preview is entirely local. Test `npm run test:accent-filter`.
