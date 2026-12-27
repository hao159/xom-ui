/**
 * Independent Xóm UI appearance profiles. Inspiration is documented in
 * docs/theme-presets.md. No upstream framework classes, assets or CSS copied.
 */
const freezeProfile = p => Object.freeze({
  ...p, light:Object.freeze(p.light??{}), dark:Object.freeze(p.dark??{}),
  layout:Object.freeze(p.layout??{})
});
const definitions=[
  freezeProfile({
    id:'xom',name:'Xóm Classic',description:'Teal chuyên nghiệp, đường kẻ rõ và mật độ vừa.'
  }),
  freezeProfile({
    id:'shadcn',name:'Shadcn-inspired',description:'Trung tính tối giản, nét mảnh, bảng không sọc.',
    light:{accent:'#242426',surface:'#ffffff',surfaceAlt:'#f5f5f6',text:'#18181a',muted:'#55555a',border:'#e0e0e3',danger:'#b52540',radius:9,fontSize:14},
    dark:{accent:'#eaeaec',surface:'#19191c',surfaceAlt:'#232326',text:'#f2f2f4',muted:'#b9b9c0',border:'#39393d',danger:'#ff9ba8',radius:9,fontSize:14},
    layout:{header:'surface',panel:'surface',stripe:'surface',input:'surface',picker:'surface',chip:'hover',inlineRule:0,buttonRatio:.78,controlRatio:.78,headerWeight:600,buttonWeight:560,elevation:'minimal',focusWidth:2}
  }),
  freezeProfile({
    id:'heroui',name:'HeroUI-inspired',description:'Mềm, bo tròn, input nền nhẹ và mật độ cân đối.',
    light:{accent:'#504dce',surface:'#ffffff',surfaceAlt:'#f2f2fa',text:'#26243a',muted:'#5b5a72',border:'#dddcec',danger:'#b32958',radius:18,fontSize:14,density:'comfortable'},
    dark:{accent:'#a7a1ff',surface:'#202030',surfaceAlt:'#303045',text:'#f5f3ff',muted:'#c0bdd6',border:'#46465e',danger:'#ff99bc',radius:18,fontSize:14,density:'comfortable'},
    layout:{header:'surfaceAlt',panel:'surface',stripe:'hover',input:'surfaceAlt',picker:'surfaceAlt',chip:'selected',inlineRule:0,buttonRatio:.95,controlRatio:.82,headerWeight:650,buttonWeight:600,elevation:'soft',focusWidth:3}
  }),
  freezeProfile({
    id:'material',name:'Material-inspired',description:'Nền màu tonal, nút tròn, input có nét chân.',
    light:{accent:'#71518b',surface:'#fffaf7',surfaceAlt:'#eee8f3',text:'#302638',muted:'#63566b',border:'#d8cddd',danger:'#982e43',radius:20,fontSize:14},
    dark:{accent:'#dfb8ff',surface:'#251f2c',surfaceAlt:'#352a40',text:'#f6edf9',muted:'#cec1d4',border:'#53455c',danger:'#ffb0b8',radius:20,fontSize:14},
    layout:{header:'surfaceAlt',panel:'surfaceAlt',stripe:'surface',input:'surfaceAlt',picker:'surfaceAlt',chip:'selected',inlineRule:0,buttonRatio:2,controlRatio:.65,headerWeight:600,buttonWeight:600,elevation:'tonal',focusWidth:2}
  }),
  freezeProfile({
    id:'antd',name:'Ant Design-inspired',description:'Enterprise gọn, xanh công việc, hàng dày thông tin.',
    light:{accent:'#1667d2',surface:'#ffffff',surfaceAlt:'#f2f6fb',text:'#192634',muted:'#536376',border:'#d8e1ed',danger:'#be2828',radius:6,fontSize:13,density:'compact'},
    dark:{accent:'#6da9ff',surface:'#171e29',surfaceAlt:'#223044',text:'#eef3fb',muted:'#b8c7d7',border:'#3b4b61',danger:'#ff9b99',radius:6,fontSize:13,density:'compact'},
    layout:{header:'surfaceAlt',panel:'surface',stripe:'surface',input:'surface',picker:'surface',chip:'hover',inlineRule:1,buttonRatio:.7,controlRatio:.7,headerWeight:670,buttonWeight:500,elevation:'minimal',focusWidth:2}
  }),
  freezeProfile({
    id:'fluent',name:'Fluent-inspired',description:'Gọn sắc nét, typography hệ thống, viền focus rõ.',
    light:{accent:'#0e68b7',surface:'#ffffff',surfaceAlt:'#f4f5f6',text:'#242424',muted:'#55595d',border:'#d8dbdf',danger:'#b32937',radius:4,fontSize:14,fontFamily:'"Segoe UI", system-ui, Arial, sans-serif'},
    dark:{accent:'#79b9fe',surface:'#252525',surfaceAlt:'#30343a',text:'#f3f4f6',muted:'#bdc2ca',border:'#4b4f57',danger:'#ffa8a9',radius:4,fontSize:14,fontFamily:'"Segoe UI", system-ui, Arial, sans-serif'},
    layout:{header:'surface',panel:'surface',stripe:'surface',input:'surface',picker:'surface',chip:'hover',inlineRule:0,buttonRatio:1,controlRatio:1,headerWeight:600,buttonWeight:600,elevation:'crisp',focusWidth:2}
  }),
  freezeProfile({
    id:'bootstrap',name:'Bootstrap-inspired',description:'Xanh quen thuộc, hàng sọc nhẹ, form và viền cổ điển.',
    light:{accent:'#1b62cf',surface:'#ffffff',surfaceAlt:'#edf3fa',text:'#202834',muted:'#536174',border:'#ced9e6',danger:'#b12742',radius:6,fontSize:14},
    dark:{accent:'#76b1ff',surface:'#222832',surfaceAlt:'#303948',text:'#edf3fb',muted:'#bbc9df',border:'#495568',danger:'#ff9db3',radius:6,fontSize:14},
    layout:{header:'surfaceAlt',panel:'surfaceAlt',stripe:'hover',input:'surface',picker:'surface',chip:'selected',inlineRule:0,buttonRatio:.84,controlRatio:.84,headerWeight:690,buttonWeight:540,elevation:'classic',focusWidth:3}
  }),
  freezeProfile({
    id:'daisyui',name:'daisyUI-inspired',description:'Màu ấm cá tính, nút đậm và khối tròn rõ nét.',
    light:{accent:'#aa4219',surface:'#fffaf2',surfaceAlt:'#f5ebdf',text:'#35261f',muted:'#6b5044',border:'#ddd0c3',danger:'#ab2537',radius:15,fontSize:14},
    dark:{accent:'#ffb480',surface:'#282019',surfaceAlt:'#3a2e25',text:'#f9ecdf',muted:'#d4c0ad',border:'#655144',danger:'#ffa5ac',radius:15,fontSize:14},
    layout:{header:'surfaceAlt',panel:'surfaceAlt',stripe:'hover',input:'surfaceAlt',picker:'surfaceAlt',chip:'selected',inlineRule:1,buttonRatio:1.25,controlRatio:.8,headerWeight:720,buttonWeight:700,elevation:'warm',focusWidth:3}
  })
];
export const themePresetDefinitions=Object.freeze(definitions);
const byId=new Map(definitions.map(p=>[p.id,p]));
export const hasThemePreset=id=>byId.has(id);
export const getPresetDefinition=id=>byId.get(id);
