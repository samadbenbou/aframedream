import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-simd-lstm.wasm.js?url';
import latin from '@tesseract.js-data/fra/4.0.0_best_int/fra.traineddata.gz?url';
import arabic from '@tesseract.js-data/ara/4.0.0_best_int/ara.traineddata.gz?url';

/** Reads the text of a photo on this device: the picture is not sent anywhere. The reader (about 5 MB) is loaded on first use. */
export async function readPhoto(image: Blob, script: 'latin' | 'arabic', onProgress: (part: number) => void): Promise<string> {
  const { createWorker, OEM, PSM } = await import('tesseract.js');
  // The reader adds "/fra.traineddata" to this address by itself: put it after a "?" so that our own file is still the one served.
  const langPath = `${new URL(script === 'arabic' ? arabic : latin, window.location.href).href}?file=`;
  const worker = await createWorker(script === 'arabic' ? 'ara' : 'fra', OEM.LSTM_ONLY, {
    workerPath, corePath, langPath, gzip: false, cacheMethod: 'none', workerBlobURL: false, logger: (m) => m.status === 'recognizing text' && onProgress(m.progress),
  });
  try {
    await worker.setParameters({ tessedit_pageseg_mode: PSM.SPARSE_TEXT });
    return (await worker.recognize(await prepare(image))).data.text;
  } finally {
    await worker.terminate();
  }
}

/** Grey, and at a size where letters are easy to read. */
async function prepare(image: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(image, { imageOrientation: 'from-image' });
  const scale = 1800 / Math.max(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.filter = 'grayscale(1) contrast(1.25)';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}
