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
 const page=React.useRef(null);
 React.useLayoutEffect(()=>{
  const box=ref.current;
  const room=spaces[title];
  const work=document.querySelector('.workspace');
  const before=prev.current;
  prev.current=tab;
  const panel=box.firstElementChild;
  if(!title&&before!=='Explore'&&page.current)turn(page.current,before,tab);
  work.inert=!!room;
  if(!title){box.close();return}
  if(box.open&&box.matches(':modal')===!!room)box.close();
  if(!box.open)room?box.show():box.showModal();
  panel.scrollTop=0;
  if(room&&tab!==before){page.current=panel.getBoundingClientRect();turn(page.current,before,tab)}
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
// Animate a separate paper leaf so navigation and scrolling stay responsive.
let flight;
const chapters=['Explore','Library','History','Saved'];
function turn(bounds,from,to){
 flight?.cancel();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.dataset.still==='true')return;
 const {left,top,width,height}=bounds;
 if(!width||!height)return;
 const forward=chapters.indexOf(to)>chapters.indexOf(from);
 const narrow=matchMedia('(max-width: 800px)').matches;
 const leaf=document.createElement('div');
 leaf.className='turn-leaf';
 leaf.setAttribute('aria-hidden','true');
 Object.assign(leaf.style,{left:(left+(narrow?0:width/2)*(forward?1:0))+'px',top:top+'px',
  width:width/(narrow?1:2)+'px',height:height+'px',transformOrigin:forward?'left center':'right center'});
 document.body.append(leaf);
 const pose=angle=>'perspective(1600px) rotateY('+angle*(forward?-1:1)+'deg)';
 const anim=leaf.animate([{transform:pose(0),opacity:.96},{transform:pose(60),opacity:1,offset:.35},
  {transform:pose(narrow?98:156),opacity:.88,offset:.81},{transform:pose(narrow?108:180),opacity:0}],
  {duration:narrow?300:440,easing:'cubic-bezier(.32,.06,.24,1)'});
 const clear=()=>{leaf.remove();if(flight===anim)flight=null};
 anim.oncancel=anim.onfinish=clear;
 flight=anim;
}
