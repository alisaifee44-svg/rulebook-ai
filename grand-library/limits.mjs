export const maxMB=100,maxBytes=maxMB*1024*1024,partSize=50,maxText=3000000;
export const textLimit=maxText.toLocaleString('en-US');
export const fileHint='PDF, TXT or MD · '+maxMB+' MB · '+textLimit+' characters · Automatic English OCR';
export const sizeError='Choose a file no larger than '+maxMB+' MB.';
export const textError='More than '+textLimit+' characters of text. Import a shorter range to fit browser memory.';
