/** Bounded, quoted TSV used by explicit Grid clipboard actions. */
export function parseTsv(text:string):string[][]{
 if(typeof text!=='string'||text.length>1_000_000)throw Error('Clipboard exceeds 1 MB');
 const rows:string[][]=[];let row:string[]=[],field='',quoted=false,closed=false;
 const push=()=>{row.push(field);field='';closed=false;if(row.length>200)throw Error('Too many clipboard columns')};
 const line=()=>{push();rows.push(row);row=[];if(rows.length>10000)throw Error('Too many clipboard rows')};
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){if(ch==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}else field+=ch;continue}
  if(ch==='\t'){push();continue}
  if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;line();continue}
  if(closed)throw Error('Unexpected text after quoted cell');
  if(ch==='"'){if(field)throw Error('Unexpected quote');quoted=true}else field+=ch
 }
 if(quoted)throw Error('Unterminated quoted cell');
 if(row.length||field||closed||!rows.length||!/[\r\n]$/.test(text))line();
 if(rows.some(r=>r.length!==rows[0].length)||rows.length*rows[0].length>10000)throw Error('Clipboard must be a rectangle of at most 10,000 cells');
 return rows
}
export function spreadsheetCell(value:unknown,delimiter="\t"):string{
 let text=value==null?'':value instanceof Date?value.toISOString():String(value);
 if(typeof value==='string'&&/^[\s\u0000-\u001f]*[=+\-@]/.test(text))text="'"+text;
 return /[\t\r\n"]/.test(text)||text.includes(delimiter)?'"'+text.replace(/"/g,'""')+'"':text
}
