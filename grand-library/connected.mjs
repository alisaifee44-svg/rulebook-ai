// Keep consent in memory for this tab only. Recheck the provider before each use.
let consent=null;
export async function request(path,options={}){
 if(path==='/api/ask'&&consent){
  const data=JSON.parse(options.body);
  data.explain_with=consent;
  options={...options,body:JSON.stringify(data)};
 }
 return fetch(path,options);
}
export function assistance(f,React){
 const [provider,set]=React.useState(null);
 const [enabled,toggle]=React.useState(false);
 React.useEffect(()=>{
  fetch('/api/health').then(r=>r.json()).then(info=>set(info.generator)).catch(()=>{});
 },[]);
 if(!provider)return null;
 return f.jsxs('label',{className:'explain-option',children:[
  f.jsx('input',{type:'checkbox',checked:enabled,onChange:e=>{
   consent=e.target.checked?provider:null;toggle(!!consent);
  }}),' Explain with '+(provider==='openai'?'OpenAI':'Gemini'),
  f.jsx('small',{children:'Sends your question and up to three matching passages to this provider. Applies to this tab until refresh.'})
 ]});
}
