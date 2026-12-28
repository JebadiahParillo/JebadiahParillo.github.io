// Reads PDF pages with Mozilla's PDF.js. It runs on the page because it draws on a canvas; PDF.js does its own parsing in a worker.
import { outputName } from './formats.js';
const BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438';
let lib;
async function load() {
  if (!lib) {
    lib = await import(`${BASE}/legacy/build/pdf.min.mjs`);
    lib.GlobalWorkerOptions.workerSrc = `${BASE}/legacy/build/pdf.worker.min.mjs`;
  }
  return lib;
}

// Pages as pictures ([{ name, data }]), or all the text as one string.
export async function readPdf(file, to, progress, signal) {
  const { getDocument } = await load();
  signal?.throwIfAborted();
  const task = getDocument({
    data: new Uint8Array(await file.arrayBuffer()), cMapUrl: `${BASE}/cmaps/`, standardFontDataUrl: `${BASE}/standard_fonts/`, wasmUrl: `${BASE}/wasm/`, isEvalSupported: false,
  });
  signal?.addEventListener('abort', () => task.destroy());
  try {
    const doc = await task.promise.catch(e => { throw new Error(e?.name === 'PasswordException' ? 'This PDF has a password, so it can\'t be opened here.' : 'This PDF could not be read.'); });
    const out = [], width = String(doc.numPages).length;
    for (let n = 1; n <= doc.numPages; n++) {
      signal?.throwIfAborted();
      const page = await doc.getPage(n);
      if (to === 'png' || to === 'jpg') {
        // 144 dpi, less for posters, so a page stays within what a canvas can hold.
        const size = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: Math.min(2, 8000 / Math.max(size.width, size.height)) });
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
        await page.render({ canvas, viewport, background: '#ffffff' }).promise;
        const blob = await new Promise(done => canvas.toBlob(done, to === 'jpg' ? 'image/jpeg' : 'image/png', 0.92));
        canvas.width = canvas.height = 0;
        const base = outputName(file.name, to).replace(/\.[^.]+$/, '');
        out.push({ name: doc.numPages === 1 ? `${base}.${to}` : `${base}-${String(n).padStart(width, '0')}.${to}`, data: new Uint8Array(await blob.arrayBuffer()) });
      } else {
        const { items } = await page.getTextContent();
        out.push(items.map(i => (i.str ?? '') + (i.hasEOL ? '\n' : '')).join(''));
      }
      page.cleanup();
      progress(n / doc.numPages);
    }
    if (typeof out[0] !== 'string') return out;
    const text = out.join('\n\n');
    if (!text.trim()) throw new Error('This PDF has no text in it, only pictures (a scan, probably).');
    return text;
  } finally { task.destroy(); }
}
