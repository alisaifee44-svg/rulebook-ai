export const periods=['Auto','Morning','Afternoon','Evening','Night'];
export function currentScene(hour){
 return hour<6||hour>=20?'Night':hour<12?'Morning':hour<17?'Afternoon':'Evening';
}
export function localTime(date=new Date()){
 const hours=date.getHours()+date.getMinutes()/60;
 return {hours,scene:currentScene(hours),time:date.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})};
}
export function useLight(React,mode,size){
 const [still,toggle]=React.useState(()=>{try{return localStorage.getItem('still')==='true'}catch{return false}});
 React.useLayoutEffect(()=>{
  document.body.dataset.still=String(still);
  try{localStorage.setItem('still',String(still))}catch{}
 },[still]);
 const [clock,set]=React.useState(localTime);
 React.useEffect(()=>{
   const refresh=()=>set(localTime());
   const timer=setInterval(refresh,10000);
   window.addEventListener('pageshow',refresh);
   window.addEventListener('focus',refresh);
   document.addEventListener('visibilitychange',refresh);
   return ()=>{clearInterval(timer);window.removeEventListener('pageshow',refresh);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
 },[]);
 const active=mode==='Auto'?clock.scene:mode;
 React.useLayoutEffect(()=>{
  const style=document.documentElement.style;
  document.body.dataset.theme=active;
  style.setProperty('--reading',size+'px');
  const fraction=mode==='Auto'?Math.min(1,Math.max(0,(clock.hours-6)/11)):.4;
  style.setProperty('--arc',(fraction*36-18)+'deg');
  style.setProperty('--intensity',(.34+.5*Math.sin(Math.PI*fraction)).toFixed(3));
  try{localStorage.setItem('lightMode',JSON.stringify(mode));localStorage.setItem('size',JSON.stringify(size))}catch{}
 },[active,mode,size,clock.hours]);
 return {...clock,active,still,toggle};
}
export const spaces={'Document library':'Library',History:'History','Saved answers':'Saved'};
export function useRoom(React,ref,title){
 const tab=spaces[title]||'Explore';
 const prev=React.useRef('Explore');
 React.useLayoutEffect(()=>{
  const box=ref.current;
  const room=spaces[title];
  const work=document.querySelector('.workspace');
  const before=prev.current;
  prev.current=tab;
  if(room&&tab!==before&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
   const order=['Explore','Library','History','Saved'];
   const dx=order.indexOf(tab)>order.indexOf(before)?32:-32;
   const panel=box.firstElementChild;
   panel.getAnimations().filter(a=>a.id==='enter-room').forEach(a=>a.cancel());
   panel.animate([{opacity:.22,transform:'translateX('+dx+'px)'},{opacity:1,transform:'none'}],
     {id:'enter-room',duration:255,easing:'cubic-bezier(.22,.74,.24,1)'});
  }
  work.inert=!!room;
  if(!title){box.close();return}
  if(box.open&&box.matches(':modal')===!!room)box.close();
  if(!box.open)room?box.show():box.showModal();
  box.firstElementChild.scrollTop=0;
  if(room&&!box.contains(document.activeElement))box.querySelector('.close')?.focus({preventScroll:true});
 },[title]);
 return tab;
}
export function choices(f,modes,selected,change,clock){
 const hints={Auto:'Local time ✦ '+clock.time+' ✦ '+clock.scene,Morning:'Sunlight & drifting pollen',Afternoon:'Golden rays & petals',Evening:'Sunset & autumn leaves',Night:'Moonlight & fireflies'};
 return f.jsx('div',{className:'options skies',children:[...modes.map(m=>f.jsxs('button',{
  'aria-pressed':selected===m,onClick:()=>change(m),'data-sky':m,
  children:[f.jsx('span',{className:'swatch','aria-hidden':true,style:{backgroundImage:'url(/atrium-'+(m==='Auto'?clock.scene:m).toLowerCase()+'.webp)'}}),
   f.jsxs('span',{children:[m,f.jsx('small',{children:hints[m]})]}),selected===m&&f.jsx('span',{'aria-hidden':true,children:'✓'})]
 },m)),f.jsx('button',{className:'motion-toggle',onClick:()=>clock.toggle(!clock.still),children:clock.still?'Resume library motion':'Pause library motion'})]});
}
// A single composited streak travels in navigation order. No snapshots or live blur.
let transit;
export function passage(from,to,commit){
 transit?.cancel();
 if(from===to||matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.still==='true')return commit();
 const order=['Explore','Library','History','Saved'];
 const dir=order.indexOf(to)>order.indexOf(from)?1:-1;
 const band=document.createElement('div');
 band.className='passage';
 band.setAttribute('aria-hidden','true');
 document.body.append(band);
 const animation=band.animate([
  {transform:'translate3d('+(-100*dir)+'%,0,0)',opacity:.35},
  {transform:'translate3d(0,0,0)',opacity:1,offset:.43},
  {transform:'translate3d('+(100*dir)+'%,0,0)',opacity:0}
 ],{duration:410,easing:'cubic-bezier(.29,.52,.32,1)'});
 let timer=setTimeout(commit,78);
 const dispose=()=>{band.remove();if(transit?.band===band)transit=null};
 animation.onfinish=dispose;
 transit={band,cancel(){clearTimeout(timer);animation.cancel();dispose()}};
}
