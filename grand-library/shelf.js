const titles=['Attendance','Examinations','Academic Leave','Scholarships','Campus Life','Registration','Tuition Fees','Academic Standing','Workplace','Tenancy','Returns','Rail Travel','Sports Club','Privacy','Festivals','Ceramics'];
const order=[3,12,9,5,14,1,8,11,10,0,13,6,15,4,2,7];
const cloth=['#7a342c','#344b45','#b07c44','#31394c','#855148','#525c39','#723242','#2e4b52','#9d6036','#4b3941','#465743','#b08251','#763f2c','#314151','#715341','#485148'];
const heights=[90,81,95,86,75,93,99,87,80,93,97,83,90,78,94,87];
const widths=[11,8,13,10,7,10,14,9,10,10,11,8,12,9,9,11];
const motifs=[
'M16 2C16 9 9 16 2 16Q16 18 16 30Q18 18 30 16Q18 14 16 2ZM16 8V24M8 16H24',
'M16 29V4M16 19Q3 17 5 8Q14 8 16 19ZM16 24Q28 22 27 14Q18 14 16 24ZM16 13Q25 10 23 3Q16 5 16 13Z',
'M2 11L16 3L30 11ZM4 14H28M4 26H28M2 29H30M7 15V24M13 15V24M19 15V24M25 15V24',
'M16 3L28 9V20L16 29L4 20V9ZM16 9L22 16L16 23L10 16Z',
'M3 21Q16 -8 29 21ZM3 25H29M7 29H25M16 3V0M6 8L3 5M26 8L29 5',
'M16 29C16 13 1 18 3 8C6 0 16 8 16 16C16 8 26 0 29 8C31 18 16 13 16 29ZM8 23H24M11 27H21'];
export function shelf(f,docs,open,all,ask){
 const built=docs.filter(d=>!d.uploaded);
 const items=[...docs.filter(d=>d.uploaded),...order.map(i=>built[i]).filter(Boolean)];
 return f.jsxs(f.Fragment,{children:[flights(f,built,open,ask),f.jsxs('section',{className:'collection','aria-label':'Bookshelf',children:[
 f.jsxs('div',{className:'shelfbar',children:[f.jsx('h2',{children:'On the shelf'}),f.jsx('span',{children:'Fictional examples'+(items.length>built.length?' and your imports':'')}),f.jsx('button',{onClick:all,children:'View library'})]}),
 f.jsx('div',{className:'shelfscroll',children:f.jsx('div',{className:'shelfrow',children:items.map((d,k)=>{
 const i=k%16, label=d.uploaded?d.document_title:titles[built.indexOf(d)];
 return f.jsxs('button',{className:'spine style'+i%4,'aria-label':'Read '+d.document_title,onClick:e=>unfold(e.currentTarget,d,open,ask),
 style:{'--cloth':cloth[i],'--h':heights[i]+'%','--w':widths[i]},children:[
 f.jsx('span',{className:'gild'}),
 f.jsx('svg',{viewBox:'0 0 32 32',fill:'none',stroke:'currentColor',strokeWidth:1.35,'aria-hidden':true,children:f.jsx('path',{d:motifs[i%6]})}),
 f.jsx('span',{className:'lettering',children:label}),f.jsx('span',{className:'endband',children:i%3?'✧':'❦'})]},d.document_id)
 })})}),f.jsx('div',{className:'walnut'})]})]});
}
export function prompts(doc){
 if(doc)return doc.question?[doc.question]:[];
 return ['When is rent due?','How many remote days can I take?','When do the tennis courts close?'];
}

function unfold(spine,doc,open,ask){
 const pages=doc.sections;
 if(!pages?.length)return open(doc.document_id);
 const book=document.createElement('dialog');
 book.className='unfold';
 book.setAttribute('aria-label',doc.document_title);
 book.style.setProperty('--binding',spine.style.getPropertyValue('--cloth'));
 book.innerHTML=`<div class="spread">
 <div class="frontispiece"><h2></h2><small></small></div>
 <div class="parchment">
 <button class="shut" aria-label="Close book">×</button>
 <div class="turner"><button aria-label="Previous section">‹</button><span aria-live="polite"></span><button aria-label="Next section">›</button></div>
 <article tabindex="0"><h3></h3><p></p></article>
 <footer><button>Read in library</button><button>Ask this book</button></footer>
 </div></div>`;
 const find=sel=>book.querySelector(sel);
 const [close,back,next,read,question]=book.querySelectorAll('button');
 const cover=find('.frontispiece');
 cover.prepend(spine.querySelector('svg').cloneNode(true));
 find('h2').textContent=doc.document_title;
 find('small').textContent=doc.uploaded?'Your import':'Fictional example';
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let index=0;
 function show(n){
  if(n<0||n>=pages.length)return;
  const page=pages[n],article=find('article');
  if(index!==n&&!reduced){
   article.getAnimations().forEach(a=>a.cancel());
   article.animate([{opacity:.1,transform:'perspective(900px) rotateY('+(n>index?-65:65)+'deg)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
  }
  index=n;
  find('.turner span').textContent='Section '+(index+1)+' of '+pages.length;
  find('h3').textContent=page.section_title;
  find('p').textContent=page.content;
  article.scrollTop=0;
  back.disabled=index===0;next.disabled=index===pages.length-1;
 }
 book.onkeydown=e=>{
  if(e.key==='ArrowRight')show(index+1);
  if(e.key==='ArrowLeft')show(index-1);
 };
 let start;
 book.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null};
 book.ontouchend=e=>{
  if(!start)return;
  const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
  start=null;
  if(Math.abs(dx)>Math.max(45,2*Math.abs(dy)))show(index+(dx<0?1:-1));
 };
 back.onclick=()=>show(index-1);
 next.onclick=()=>show(index+1);
 close.onclick=()=>book.close();
 book.onclick=e=>{if(e.target===book)book.close()};
 book.onclose=()=>book.remove();
 read.onclick=()=>{book.close();open(doc.document_id+'|'+pages[index].section_number)};
 question.onclick=()=>{book.close();ask(doc.document_id)};
 show(0);
 document.body.append(book);
 book.showModal();
 if(!reduced){
  const r=spine.getBoundingClientRect(),s=find('.spread');
  s.animate([{transform:'translate('+(r.x+r.width/2-innerWidth/2)+'px,'+(r.y+r.height/2-innerHeight/2)+'px) scale(.17) rotate(-5deg)',opacity:.25},{transform:'none',opacity:1}],{duration:470,easing:'cubic-bezier(.18,.8,.24,1)'});
  cover.animate([{transform:'perspective(1400px) rotateY(158deg)'},{transform:'perspective(1400px) rotateY(0deg)'}],{duration:580,delay:65,fill:'backwards',easing:'cubic-bezier(.22,.74,.22,1)'});
 }
}

function flights(f,docs,open,ask){
 const travelers=[['sample-1','#80384a',2],['sample-6','#175656',4],['sample-3','#373768',0],['sample-5','#405137',3],['sample-4','#924923',1],['sample-7','#58344e',5]];
 return f.jsx('div',{className:'flights',children:travelers.map(([id,color,icon],n)=>{
  const doc=docs.find(d=>d.document_id===id);
  if(!doc)return null;
  const [title,subject]=doc.document_title.split(' · ');
  return f.jsxs('button',{className:'traveler flight'+n,style:{'--cloth':color},
    'aria-label':'Open flying book '+title,onClick:e=>unfold(e.currentTarget,doc,open,ask),
    children:[f.jsxs('span',{className:'airbook','aria-hidden':true,children:[
      f.jsx('span',{className:'airpage',children:subject}),
      f.jsxs('span',{className:'airlid',children:[
       f.jsxs('span',{className:'airfront',children:[
        f.jsx('svg',{viewBox:'0 0 32 32',fill:'none',stroke:'currentColor',strokeWidth:1.4,children:f.jsx('path',{d:motifs[icon]})}),
        f.jsx('span',{children:title})]}),
       f.jsx('span',{className:'airback',children:title})]})
     ]}),f.jsx('span',{className:'airtitle',children:title})]},id);
 })});
}
