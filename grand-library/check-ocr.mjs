import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';

for(const file of ['tesseract.esm.min.js','worker.min.js','tesseract-core-lstm.wasm.js','tesseract-core-simd-lstm.wasm.js','eng.traineddata.gz']){
 const bytes=readFileSync('dist/ocr/'+file);
 assert.ok(bytes.equals(readFileSync('client/ocr/'+file)),file);
 if(file.endsWith('.gz'))assert.ok(gunzipSync(bytes).length>0);
 else assert.ok(bytes.length>0);
}
console.log('Verified bundled OCR assets and English language data.');
