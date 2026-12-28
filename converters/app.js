import { KINDS, describe, mimeOf, outputName } from './formats.js';
import { CATEGORIES, convertUnit, formatNumber } from './units.js';

const $ = s => document.querySelector(s);
const el = (tag, cls = '', text = '') => { const n = document.createElement(tag); n.className = cls; n.textContent = text; return n; };
const size = b => (b < 1e3 ? `${b} B` : b < 1e6 ? `${(b / 1e3).toFixed(0)} kB` : b < 1e9 ? `${(b / 1e6).toFixed(1)} MB` : `${(b / 1e9).toFixed(2)} GB`);
const BTN = 'px-4 py-2 rounded border border-panel-500 hover:border-petrol hover:text-petrol disabled:opacity-40 disabled:pointer-events-none';

/* ---------- worker ---------- */
let worker, nextId = 1;
function send(message, onProgress, signal) {
  signal?.throwIfAborted();
  worker ??= new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
  const id = nextId++;
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.id !== id) return;
      if (data.progress) return onProgress(data.progress.stage, data.progress.value);
      if (data.error) reject(Object.assign(new Error(data.error), { crashed: data.crashed })); else resolve(data);
    };
    worker.onerror = e => reject(Object.assign(new Error(e.message || 'The converter could not start.'), { broken: true }));
    worker.postMessage({ id, ...message });
  });
}
// Ending the worker is the only way to interrupt a conversion.
function endWorker() { worker?.terminate(); worker = undefined; }

// ImageMagick's own SVG reader misses fonts and styles, so the browser draws SVG first.
async function drawSvg(file) {
  const url = URL.createObjectURL(new Blob([await file.arrayBuffer()], { type: 'image/svg+xml' }));
  try {
    const img = new Image(); img.src = url;
    await img.decode().catch(() => { throw new Error('This SVG could not be drawn.'); });
    const w = img.naturalWidth || 512, h = img.naturalHeight || 512, k = Math.min(Math.max(1, 1024 / Math.max(w, h)), 8000 / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
    return new File([blob], file.name);
  } finally { URL.revokeObjectURL(url); }
}

export async function convert(file, to, onProgress = () => {}, signal) {
  const from = describe(file.name), { engine } = from.outputs.find(o => o.ext === to);
  if (engine === 'pdf') {
    const { readPdf } = await import('./pdf.js');
    onProgress('loading converter');
    const got = await readPdf(file, to, v => onProgress('reading pages', v), signal);
    if (to === 'txt') return { name: outputName(file.name, 'txt'), data: got };
    if (to === 'docx') return send({ file: new File([got], file.name), from: 'txt', to, engine: 'document' }, onProgress, signal);
    return got.length === 1 ? got[0] : send({ files: got, name: outputName(file.name, 'zip') }, onProgress, signal);
  }
  if (from.ext === 'svg') return send({ file: await drawSvg(file), from: 'png', to, engine }, onProgress, signal);
  return send({ file, to, engine }, onProgress, signal);
}

/* ---------- file list ---------- */
const jobs = [];
let busy = false;
function refresh() {
  $('#fileActions').classList.toggle('hidden', !jobs.length);
  $('#convertAll').disabled = !jobs.some(j => j.state === 'ready');
}
function addFiles(files) {
  for (const file of files) {
    const info = describe(file.name), li = el('li', 'rounded-lg border border-panel-600 bg-panel-800 p-4 flex flex-wrap items-center gap-x-4 gap-y-3 font-mono text-sm');
    const about = el('div', 'min-w-0 flex-1 basis-48');
    about.append(el('div', 'truncate', file.name), el('div', 'text-xs text-ink-500 mt-1', `${size(file.size)} · ${info.kind === 'other' ? 'unknown type, can be packed' : info.kind}`));
    const label = el('label', 'flex items-center gap-2 text-ink-500 text-xs', 'to');
    const pick = el('select', 'bg-panel-900 border border-panel-500 rounded px-2 py-2 text-ink-100 text-sm');
    pick.setAttribute('aria-label', `Convert ${file.name} to`);
    info.outputs.forEach(o => pick.add(new Option(o.label, o.ext)));
    label.append(pick);
    const go = el('button', BTN, 'convert'), drop = el('button', 'text-ink-500 hover:text-petrol px-2 py-2', '✕');
    drop.setAttribute('aria-label', `Remove ${file.name}`);
    const result = el('div', 'basis-full text-xs text-ink-300 empty:hidden');
    result.setAttribute('role', 'status');
    li.append(about, label, go, drop, result);
    const job = { file, info, pick, go, result, li, state: 'ready' };
    go.onclick = () => (job.state === 'running' ? halt(job) : start([job]));
    pick.onchange = () => { reset(job); refresh(); };
    drop.onclick = () => { halt(job); reset(job); jobs.splice(jobs.indexOf(job), 1); li.remove(); refresh(); };
    jobs.push(job); $('#files').append(li);
  }
  refresh();
}
function reset(job) {
  if (job.url) URL.revokeObjectURL(job.url);
  job.url = undefined; job.state = 'ready'; job.result.replaceChildren();
}
// Frees the queue at once, whichever step the job is in.
function halt(job) { if (job.state === 'running') { endWorker(); job.abort.abort(new Error('Stopped.')); } }
const queue = [];
async function start(list) {
  for (const j of list) if (j.state !== 'running' && !queue.includes(j)) { reset(j); j.state = 'waiting'; j.result.textContent = 'waiting'; j.pick.disabled = true; queue.push(j); }
  refresh();
  if (busy) return;
  busy = true;
  while (queue.length) {
    const job = queue.shift();
    if (jobs.includes(job)) await run(job);
  }
  busy = false; refresh();
}
async function run(job) {
  const to = job.pick.value, { result } = job;
  job.state = 'running'; job.abort = new AbortController(); job.go.textContent = 'stop';
  const { signal } = job.abort, stopped = new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
  const show = (stage, value) => { if (!signal.aborted) result.textContent = `${stage}${value === undefined ? '…' : ` ${Math.round(value * 100)}%`}`; };
  show('starting');
  try {
    const out = await Promise.race([convert(job.file, to, show, signal), stopped]);
    job.state = 'done';
    if (out.print) {
      const b = el('button', 'text-petrol underline underline-offset-4', 'open the print dialog and choose “Save as PDF”');
      b.onclick = () => print(out.print); result.replaceChildren(b);
    } else {
      const ext = out.name.split('.').pop(), blob = new Blob([out.data], { type: mimeOf(ext) }), a = el('a', 'text-petrol underline underline-offset-4 break-all', `download ${out.name}`);
      job.url = a.href = URL.createObjectURL(blob); a.download = out.name;
      result.replaceChildren(a, el('span', 'text-ink-500', ` ${size(blob.size)}`));
    }
    if (out.note) result.append(el('div', 'text-ink-500 mt-1', out.note));
  } catch (e) {
    job.state = 'failed';
    if (e.crashed || e.broken) endWorker();
    if (e.crashed) { result.textContent = 'The converter ran out of room or crashed on this file. A smaller file may work.'; } else result.textContent = e.message;
  }
  job.go.textContent = 'convert'; job.pick.disabled = false; refresh();
}
// The document is printed from a frame that can't run scripts or load anything from the network,
// so a picture linked in it can't tell another site that it was opened.
const OFFLINE = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline' data:">`;
function print(html) {
  const at = /<head[^>]*>/i.exec(html), cut = at ? at.index + at[0].length : 0;
  $('#printFrame')?.remove();
  const f = el('iframe', 'fixed w-0 h-0 border-0 opacity-0 pointer-events-none');
  f.id = 'printFrame'; f.title = 'Document to print'; f.setAttribute('sandbox', 'allow-same-origin allow-modals'); f.srcdoc = html.slice(0, cut) + OFFLINE + html.slice(cut);
  f.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); };
  document.body.append(f);
}

const zone = $('#dropZone'), input = $('#fileInput');
input.onchange = () => { addFiles(input.files); input.value = ''; };
// Dropping a file anywhere on the page works; missing the box must not open the file instead.
addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); zone.classList.add('border-petrol'); } });
addEventListener('dragleave', e => { if (!e.relatedTarget) zone.classList.remove('border-petrol'); });
addEventListener('drop', e => { if (!e.dataTransfer?.files.length) return; e.preventDefault(); zone.classList.remove('border-petrol'); addFiles(e.dataTransfer.files); });
$('#convertAll').onclick = () => start(jobs.filter(j => j.state === 'ready'));
$('#clearFiles').onclick = () => { queue.length = 0; jobs.forEach(j => { halt(j); reset(j); j.li.remove(); }); jobs.length = 0; refresh(); };

$('#formats').append(...KINDS.map(k => {
  const d = el('div', 'rounded-lg border border-panel-600 bg-panel-800 p-4');
  d.append(el('h3', 'font-mono text-xs text-petrol uppercase tracking-wider', k.id),
    el('p', 'text-ink-300 mt-2 break-words', k.inputs.join(' ')),
    el('p', 'text-ink-500 mt-2 break-words', `to ${k.outputs.map(o => o.ext).filter((x, i, a) => a.indexOf(x) === i).join(' ')}`),
    el('p', 'text-ink-500 mt-2 font-mono text-xs', `loads ${k.download} once`));
  return d;
}));

/* ---------- units ---------- */
const val = $('#unitValue'), from = $('#unitFrom'), to = $('#unitTo'), out = $('#unitResult');
let cat = CATEGORIES[0];
function choose(c) {
  cat = c;
  [...$('#unitCats').children].forEach((b, i) => b.setAttribute('aria-pressed', CATEGORIES[i] === c));
  for (const s of [from, to]) s.replaceChildren(...c.units.map(x => new Option(`${x.label} (${x.symbol})`, x.id)));
  [from.value, to.value] = c.pair;
  compute();
}
function compute() {
  const v = val.value.trim() === '' ? NaN : Number(val.value), a = cat.units.find(x => x.id === from.value), b = cat.units.find(x => x.id === to.value);
  out.textContent = `${formatNumber(convertUnit(v, a.id, b.id, cat.id))} ${b.symbol}`;
  $('#unitAll').replaceChildren(...cat.units.filter(x => x !== a).map(x => {
    const r = el('div', 'flex justify-between gap-4 border-b border-panel-700 py-2');
    r.append(el('dt', 'text-ink-500', x.label), el('dd', 'text-right break-all', `${formatNumber(convertUnit(v, a.id, x.id, cat.id))} ${x.symbol}`));
    return r;
  }));
}
$('#unitCats').append(...CATEGORIES.map(c => { const b = el('button', 'chip border border-panel-500 rounded px-3 py-1.5 text-ink-300', c.label); b.onclick = () => choose(c); return b; }));
val.oninput = from.onchange = to.onchange = compute;
$('#unitSwap').onclick = () => { [from.value, to.value] = [to.value, from.value]; compute(); };
choose(cat);
