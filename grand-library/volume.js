const page=(title,n)=>{
 const initial=['','P','R','A'][n];
 const words=['','Find the rule in its original setting.','Read each clause beside its source.','Ask a question of the selected book.'][n];
 return `<span class="folio"><svg viewBox="0 0 100 125" width="100%" height="100%" aria-hidden="true" fill="#412719" font-family="Georgia,serif">
 <path d="M11 12H39M61 12H89M11 112H39M61 112H89" stroke="#a06930" stroke-width="2"/>
 <path fill="#9a472c" d="M50 4Q50 12 59 12Q50 12 50 20Q50 12 41 12Q50 12 50 4"/>
 <text x="50" y="34" text-anchor="middle" font-size="15" font-style="italic">${title}</text>
 <text x="11" y="67" font-size="34" fill="#842b26" font-weight="bold">${initial}</text>
 <path stroke="#634027" stroke-width="3.7" d="M39 44H87M39 54H80M39 64H88M12 75H87M12 85H${n===2?64:83}"/>
 <text x="50" y="99" font-size="5" text-anchor="middle">${words}</text>
 <text x="50" y="116" font-size="12" text-anchor="middle">${n}</text></svg></span>`;
};
export const volume=`<span class="codex">
<span class="binding"></span><span class="paper-block"></span><span class="fore-edge"></span><span class="foot-edge"></span><span class="bookmark"></span>
${page("The Charter",3)}
<span class="leaf second">${page("Contents",2)}</span>
<span class="leaf first">${page("Preface",1)}</span>
<span class="lid"><span class="outside"><span class="inlay"><span>✦</span><span>The<br><em>Rulebook</em></span><span>❧</span></span></span><span class="inside"></span></span>
</span>`;

// The hit areas stay still as the two books turn around their spines.
let frame=0,x,y;
function reset(){
 cancelAnimationFrame(frame); frame=0;
 document.querySelectorAll('.desk-volume.unfold').forEach(el=>el.classList.remove('unfold'));
}
function track(e){
 if(e.pointerType==='touch')return;
 if(!e.target.closest('header,.book,.display')){if(frame||document.querySelector('.desk-volume.unfold'))reset();return}
 x=e.clientX;y=e.clientY;
 if(frame)return;
 frame=requestAnimationFrame(()=>{
  frame=0;
  for(const mark of document.querySelectorAll('.desk-volume')){
   const r=mark.getBoundingClientRect(),big=r.width>70;
   const pad=big?r.width*(mark.classList.contains("unfold")?.61:.38):20;
   const over=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom))<pad;
   mark.classList.toggle('unfold',over && !document.querySelector('dialog[open]'));
  }
 });
}
document.addEventListener('pointermove',track,{passive:true});
document.addEventListener('pointerleave',reset);
window.addEventListener('blur',reset);
window.addEventListener('scroll',reset,{passive:true});
document.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch')return;
 const mark=e.target.closest('.brand,.book')?.querySelector('.desk-volume');
 if(mark){mark.classList.add('unfold');setTimeout(()=>mark.classList.remove('unfold'),1300)}
});
