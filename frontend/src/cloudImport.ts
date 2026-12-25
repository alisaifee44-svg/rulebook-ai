import workerURL from "pdfjs-dist/build/pdf.worker.min.mjs?url";

export async function extract(file: File) {
  const pages: string[] = [];
  if (/\.pdf$/i.test(file.name)) {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = workerURL;
    const task = pdf.getDocument({data: await file.arrayBuffer(), isEvalSupported:false});
    task.onPassword = () => { void task.destroy(); };
    try {
      const doc = await task.promise;
      if(doc.numPages > 80) throw Error("Choose a PDF with 80 pages or fewer.");
      for(let i=1;i<=doc.numPages;i++) {
        const page = await doc.getPage(i);
        const data = await page.getTextContent();
        pages.push(data.items.map(item => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("").trim());
        page.cleanup();
      }
    } finally { await task.destroy(); }
  } else if (/\.(txt|md)$/i.test(file.name)) {
    pages.push(new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer()));
  } else throw Error("Choose PDF, TXT or Markdown.");
  if(!pages.join("").trim()) throw Error("No readable text. Scanned PDFs need OCR first.");
  if(pages.join("").length>120000) throw Error("Choose a file with at most 120,000 characters.");
  return JSON.stringify({name:file.name,pages});
}
