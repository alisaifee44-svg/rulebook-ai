import {maxBytes,partSize,maxText,sizeError,textError} from './limits.mjs';
const worker='/assets/pdf.worker.min-wgc6bjNh.mjs';
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
async function scanner(logger){
 const {default:ocr}=await import('/ocr/tesseract.esm.min.js');
 return ocr.createWorker('eng',1,{
  workerPath:'/ocr/worker.min.js',workerBlobURL:false,
  corePath:'/ocr',langPath:'/ocr',
  cacheMethod:'none',logger,errorHandler:err=>console.warn('OCR engine',err)
 });
}
export async function extract(file,progress=()=>{},signal){
 const started=performance.now();
 if(file.size>maxBytes)throw Error(sizeError);
 let length=0,scans=0;
 const pages=[],missing=[],uncertain=[];
 function add(text,index=pages.length){
  length+=text.length;
  if(length>maxText)throw Error(textError);
  pages[index]=text;
 }
 if(/\.pdf$/i.test(file.name)){
  const pdf=await import('./pdf-CE_K4jFx.js');
  pdf.GlobalWorkerOptions.workerSrc=worker;
  const task=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false});
  let locked=false,finished=0;
  const parallel=navigator.hardwareConcurrency>=4&&(navigator.deviceMemory??4)>=4;
  const lanes=Array.from({length:parallel?2:1},()=>({fraction:0}));
  let prefix='',total=0;
  function report(){
   const percent=Math.min(99,Math.floor(100*(finished+lanes.reduce((sum,l)=>sum+l.fraction,0))/total));
   const active=lanes.filter(l=>l.page).map(l=>l.page).sort((a,b)=>a-b);
   progress(prefix+finished+' of '+total+' pages read · '+percent+'%'+
    (active.length?' · Scanning '+active.join(' & '):''));
  }
  task.onPassword=()=>{locked=true;task.destroy()};
  async function scan(page,lane){
   lane.page=page.pageNumber;report();
   const view=page.getViewport({scale:1});
   const scale=Math.min(3,2600/Math.max(view.width,view.height));
   const viewport=page.getViewport({scale});
   const canvas=document.createElement('canvas');
   canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
   try{
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    await page.render({canvasContext:ctx,viewport}).promise;
    // Drop only perfectly white outer rows, keeping padding around the ink.
    const {width,height}=canvas;
    const pixels=new Uint32Array(ctx.getImageData(0,0,width,height).data.buffer);
    let first=0,last=pixels.length-1;
    while(first<=last&&pixels[first]===0xffffffff)first++;
    if(first>last)return '';
    while(pixels[last]===0xffffffff)last--;
    const top=Math.max(0,Math.floor(first/width)-40);
    const bottom=Math.min(height,Math.floor(last/width)+41);
    if(bottom-top<height*.85){
     const region=ctx.getImageData(0,top,width,bottom-top);
     canvas.height=region.height;
     ctx.putImageData(region,0,0);
    }
    signal?.throwIfAborted();
    lane.engine??=await scanner(({status,progress:p})=>{
     if(status==='recognizing text'){
      lane.fraction=Math.max(lane.fraction,Math.min(.99,p));
      report();
     }
    });
    signal?.throwIfAborted();
    const {data}=await lane.engine.recognize(canvas);
    if(data.text.trim()&&data.confidence<70)uncertain.push(page.pageNumber);
    return data.text.trim();
   }finally{canvas.width=canvas.height=0}
  }
  try{
   const doc=await task.promise;
   total=doc.numPages;
   const parts=Math.ceil(total/partSize);
   for(let start=1;start<=doc.numPages;start+=partSize){
    prefix=parts>1?'Part '+Math.ceil(start/partSize)+' of '+parts+' · ':'';
    let next=start,failure;
    const end=Math.min(start+partSize-1,total);
    async function consume(lane){
     while(!failure&&next<=end){
      const i=next++;
      signal?.throwIfAborted();
      report();
      const page=await doc.getPage(i);
      try{
       const content=await page.getTextContent().catch(()=>({items:[]}));
       let text=content.items.map(s=>'str' in s?s.str+(s.hasEOL?'\n':' '):'').join('').trim();
       if(text.length<160||text.includes('\ufffd')){
        const ops=await page.getOperatorList();
        const raster=ops.fnArray.some(op=>[pdf.OPS.paintImageXObject,pdf.OPS.paintInlineImageXObject,pdf.OPS.paintImageMaskXObject].includes(op));
        if((!text&&ops.fnArray.length)||raster||text.includes('\ufffd')){
         let result;
         try{result=await scan(page,lane)}
         catch(e){signal?.throwIfAborted();throw Error('Could not read the scan on page '+i+'. Reload Rulebook and retry. '+(e.message||e))}
         if(result&&(result.length>=text.length||text.includes('\ufffd'))){text=result;scans++}
         else if(raster)missing.push(i);
        }
       }
       add(text,i-1);
       finished++;
      }finally{lane.fraction=0;lane.page=0;page.cleanup()}
      if(i%8===0)await tick();
     }
    }
    // Wait for in-flight pages before releasing PDF resources on failure.
    await Promise.all(lanes.map(lane=>consume(lane).catch(e=>{failure??=e})));
    if(failure)throw failure;
    signal?.throwIfAborted();
    await doc.cleanup();
    await tick();
   }
  }catch(e){if(locked)throw Error('This PDF is locked. Choose an unlocked copy.');throw e}
  finally{await Promise.allSettled(lanes.map(l=>l.engine?.terminate()));await task.destroy()}
 }else if(/\.(txt|md)$/i.test(file.name)){
  if(file.size>maxText*3+3)throw Error(textError);
  add(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()));
 }else throw Error('Choose PDF, TXT or Markdown.');
 if(!pages.some(p=>p.trim()))throw Error('No readable text found. Try a clearer scan with upright English text.');
 progress('Indexing text…');
 await tick();
 const list=a=>a.sort((x,y)=>x-y).slice(0,6).join(', ')+(a.length>6?' and '+(a.length-6)+' more':'');
 const coverage=[pages.length>partSize?pages.length+' pages in '+Math.ceil(pages.length/partSize)+' parts.':'',
 scans?'English OCR on '+scans+(scans===1?' page.':' pages.')+' Read in '+((performance.now()-started)/1000).toFixed(1)+'s. Check quotes against the PDF.':'',
 missing.length?'Scan text not recovered on pages '+list(missing)+'.':'',
 uncertain.length?'Low confidence on pages '+list(uncertain)+'.':''].filter(Boolean).join(' ');
 return JSON.stringify({name:file.name,pages,coverage});
}
