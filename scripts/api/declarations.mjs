// Small declaration reader for the checked-in public .d.ts files. No runtime code
// executes, no vendor documentation or commercial assets are imported.
export function matching(text, start, open='{', close='}') {
  let depth=0, quote='';
  for(let i=start;i<text.length;i++) {
    const c=text[i];
    if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue}
    if(c==='/'&&text[i+1]==='*'){const end=text.indexOf('*/',i+2);if(end<0)return -1;i=end+1;continue}
    if(c==='/'&&text[i+1]==='/'){const end=text.indexOf('\n',i+2);if(end<0)return -1;i=end;continue}
    if(c==='"'||c==="'"||c==='\x60'){quote=c;continue}
    if(c===open)depth++;else if(c===close&&--depth===0)return i;
  }
  return -1;
}
export function splitMembers(body) {
  const out=[]; let start=0,brace=0,paren=0,bracket=0,quote='';
  for(let i=0;i<body.length;i++) {
    const c=body[i];
    if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue}
    if(c==='"'||c==="'"||c==='\x60'){quote=c;continue}
    if(c==='/'&&body[i+1]==='*'){i=body.indexOf('*/',i+2)+1;continue}
    if(c==='{' )brace++;if(c==='}')brace--;
    if(c==='(' )paren++;if(c===')')paren--;
    if(c==='[' )bracket++;if(c===']')bracket--;
    if(c===';'&&!brace&&!paren&&!bracket){out.push(body.slice(start,i).trim()); start=i+1}
  }
  if(body.slice(start).trim())out.push(body.slice(start).trim());
  return out.map(part=>{
    const comments=[...part.matchAll(/\/\*\*([\s\S]*?)\*\//g)].map(x=>x[1].replace(/^\s*\*\s?/gm,'').trim());
    const sig=part.replace(/\/\*[\s\S]*?\*\//g,'').trim();
    const m=/^(?:readonly\s+)?([\w$]+)(\?)?\s*([:(])/.exec(sig);
    if(!m)return null;
    return {name:m[1],optional:Boolean(m[2]),kind:m[3]==='('? 'methods':/\b(?:GridEventHandler|EventHandler)\s*</.test(sig)?'events':'options',signature:sig,comment:comments.join(' ')};
  }).filter(Boolean);
}
export function parseDeclarations(source) {
  const declarations=new Map();
  for(const m of source.matchAll(/^export (interface|class|type) (\w+)/gm)) {
    const name=m[2],start=m.index+m[0].length,next=source.indexOf('\nexport ',start);
    const statement=source.slice(start,next<0?source.length:next);
    // Only known structural types expose a member list. For union aliases
    // preserve the exact declaration and document their alternatives together.
    const obj=m[1]!=='type'||/^\s*(?:<[^\n]+?>\s*)?=\s*(?:\w+\s*&\s*)?\{/.test(statement);
    const i=obj?source.indexOf('{',start):-1;
    let members=[],signature;
    if(i>=0){
      const end=matching(source,i);
      if(end<0)throw new Error('Unterminated declaration '+name);
      members=splitMembers(source.slice(i+1,end));
      signature=source.slice(m.index,end+1).trim();
      if(m[1]==='type')signature=('export type '+name+statement.split(/\n\s*\/\*\*/)[0]).trim();
      if(name==='GridOptions') {
        for(const ev of source.slice(end+1,source.indexOf(';',end+1)).matchAll(/'([a-zA-Z]+)'/g))
          members.push({name:ev[1],kind:'events',signature:ev[1]+'?: GridEventHandler<T>',optional:true,comment:''});
      }
    } else {
      signature='export '+m[1]+' '+name+statement.split(/\n\s*\/\*\*/)[0].trimEnd();
    }
    declarations.set(name,{name,members,signature});
  }
  const functions=new Map();
  for(const m of source.matchAll(/^export (function|const|let) (\w+)(.*)$/gm)){
    // Generated native declarations can contain multi-line option objects.
    let end=m.index, parens=0, braces=0, brackets=0, quote='';
    for(;end<source.length;end++){
      const c=source[end];
      if(quote){if(c==='\\')end++;else if(c===quote)quote='';continue}
      if(c==='"'||c==="'"||c==='`'){quote=c;continue}
      if(c==='(')parens++;if(c===')')parens--;
      if(c==='{')braces++;if(c==='}')braces--;
      if(c==='[')brackets++;if(c===']')brackets--;
      if(c===';'&&!parens&&!braces&&!brackets)break;
    }
    functions.set(m[2],{name:m[2],kind:m[1]==='function'?'functions':'properties',signature:source.slice(m.index,end).trim(),optional:false,comment:''});
  }
  return {declarations,functions};
}
