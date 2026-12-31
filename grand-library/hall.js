function paused(){return document.body.dataset.still==='true'}
const ornament=`<svg viewBox="0 0 300 90" width="300" height="90" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
<defs><linearGradient id="trail"><stop stop-color="currentColor" stop-opacity="0"/><stop offset="1" stop-color="currentColor"/></linearGradient></defs>
<g id="leftWing"><path stroke="url(#trail)" d="M0 64H96"/><path d="M97 64l5 -3 5 3-5 3zM112 64h6M150 73Q136 61 117 65L117 42Q135 39 150 51V73ZM150 75Q135 66 112 70V47h5M150 70Q136 58 122 60V37Q141 39 150 51" stroke-width="1.45"/><path d="M126 44Q137 45 146 53M126 49Q137 50 146 58M126 54Q137 55 146 63" opacity=".65"/>
<path d="M106 37l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor" stroke="none"/><circle cx="120" cy="25" r="1.5" fill="currentColor"/></g>
<use href="#leftWing" transform="translate(300) scale(-1 1)"/>
<path d="M150 3Q152 23 165 25Q152 26 150 44Q148 26 135 25Q148 23 150 3" fill="currentColor"/>
<path d="M139 14l3 4m16 0 3-4m-22 22 3-4m16 0 3 4"/>
</svg>`;
export function heading(f){
 return f.jsxs('div',{className:'inscription',children:[
 f.jsx('div',{'aria-hidden':true,dangerouslySetInnerHTML:{__html:ornament}}),
 f.jsxs('h1',{children:['The Grand ',f.jsx('em',{children:'Library'})]})]});
}
export function scene(f){
 return f.jsxs('div',{ref:attach,className:'chamber','aria-hidden':true,children:[
 f.jsx('div',{className:'architecture',children:['morning','afternoon','evening','night'].map(phase=>f.jsx('div',{className:phase},phase))})]});
}
let cleanup;
function attach(room){
 cleanup?.();cleanup=null;
 if(!room)return;
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 let video;
 function cinema(){
  const layer=room.querySelector('.architecture>div.'+(document.body.dataset.theme||'Night').toLowerCase());
  if(video&&(video.parentNode!==layer||calm.matches||paused())){
   video.pause();video.remove();video.removeAttribute('src');video.load();video=null;
  }
  if(!layer||calm.matches||paused()||document.hidden){video?.pause();return}
  if(!video){
   video=document.createElement('video');
   video.muted=video.defaultMuted=video.autoplay=video.loop=video.playsInline=video.disablePictureInPicture=true;
   video.onplaying=e=>e.target.classList.add('rolling');
   video.onerror=e=>e.target.classList.remove('rolling');
   layer.append(video);
   video.src='/solstice-'+layer.className+'.mp4';
  }
  video.play().catch(()=>{});
 }
 const changes=new MutationObserver(()=>toggle());
 changes.observe(document.body,{attributes:true,attributeFilter:['data-theme','data-still']});

 function toggle(){cinema()}
 document.addEventListener('visibilitychange',toggle);
 calm.addEventListener('change',toggle);
 cleanup=()=>{
  changes.disconnect();video?.pause();
  document.removeEventListener('visibilitychange',toggle);
  calm.removeEventListener('change',toggle);
 };
 toggle();
}
