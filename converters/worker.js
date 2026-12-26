// Runs the conversions off the page's thread. Every engine is WebAssembly or plain JavaScript,
// loaded the first time it is needed from a pinned version, so files never leave the browser.
import { describe, outputName } from './formats.js';
import { rowsOf, objectToXml, videoArgs, parseJson, typed, number } from './data.js';

const NPM = 'https://cdn.jsdelivr.net/npm';
const LIB = {
  magick: `${NPM}/@imagemagick/magick-wasm@0.0.47/dist/index.js`,
  magickWasm: `${NPM}/@imagemagick/magick-wasm@0.0.47/dist/x86/magick.wasm`,
  ffmpeg: `${NPM}/@ffmpeg/core@0.13.0/dist/esm/ffmpeg-core.js`,
  ffmpegWasm: `${NPM}/@ffmpeg/core@0.13.0/dist/esm/ffmpeg-core.wasm`,
  pandoc: `${NPM}/pandoc-wasm@1.2.0/core.js/+esm`,
  pandocWasm: 'https://unpkg.com/pandoc-wasm@1.2.0/src/pandoc.wasm', // too big for jsDelivr
  sheetjs: 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs',   // npm's copy is old and has known holes
  yaml: `${NPM}/js-yaml@5.6.1/dist/browser/js-yaml.esm.min.mjs`,
  toml: `${NPM}/smol-toml@1.9.1/+esm`,
  xml: `${NPM}/fast-xml-parser@5.12.2/+esm`,
  sevenZip: `${NPM}/7z-wasm@1.2.0/7zz.es6.js`,
  sevenZipWasm: `${NPM}/7z-wasm@1.2.0/7zz.wasm`,
};

let job = 0;
const progress = (stage, value) => postMessage({ id: job, progress: { stage, value } });
const once = make => { let p; return () => (p ??= make().catch(e => { p = undefined; throw e; })); };

async function download(url, retry = true) {
  try {
    const res = await fetch(url, { cache: retry ? 'default' : 'no-store' });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const total = +res.headers.get('content-length') || 0, parts = [];
    let got = 0;
    for (const reader = res.body.getReader(); ;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value); got += value.length;
      if (total) progress('loading converter', Math.min(got / total, 1));
    }
    return new Uint8Array(await new Blob(parts).arrayBuffer());
  } catch (e) {
    // Two tabs fetching the same big file can break each other's cached copy, so try once more without the cache.
    if (retry) return download(url, false);
    throw new Error(`The converter could not be downloaded (${e.message}). Check the connection and try again.`);
  }
}
const bytesOf = async file => new Uint8Array(await file.arrayBuffer());
const textOf = async file => {
  const b = await bytesOf(file);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
};

/* ---------- images ---------- */
const magick = once(async () => {
  const M = await import(LIB.magick);
  await M.initializeImageMagick(await download(LIB.magickWasm));
  return M;
});
const ANIMATED = ['gif', 'webp'], PAGED = ['tiff', 'pdf'];
// These have no signature, or look like plain TIFF, so ImageMagick needs telling.
const HINT = 'tga ico cur wbmp dng cr2 cr3 nef arw raf orf rw2 pef srw'.split(' ');
async function image(file, from, to) {
  const M = await magick(), data = await bytesOf(file), F = M.MagickFormat;
  const settings = new M.MagickReadSettings(HINT.includes(from) ? { format: from.toUpperCase() } : {});
  const target = { jpg: F.Jpeg, pdf: F.Pdf, jp2: F.Jp2, ico: F.Ico }[to] || to.toUpperCase();
  const prep = img => {
    img.autoOrient();
    if (to === 'jpg' || to === 'bmp' || to === 'pdf') { img.backgroundColor = M.MagickColors.White; img.alpha(M.AlphaAction.Remove); }
    if (to === 'ico' && (img.width > 256 || img.height > 256)) img.resize(256, 256);
    if (to === 'jpg') img.quality = 90;
  };
  const out = []; let note;
  const keep = bytes => { out.push({ data: bytes.slice() }); };
  M.ImageMagick.readCollection(data, settings, all => {
    const many = all.length > 1 && ((ANIMATED.includes(from) && ANIMATED.includes(to)) || (['gif', 'webp', 'tiff'].includes(from) && PAGED.includes(to)));
    if (many) {
      if (ANIMATED.includes(from)) all.coalesce();
      all.forEach(prep); all.write(target, keep);
    } else {
      const img = from === 'ico' || from === 'cur' ? [...all].sort((a, b) => b.width - a.width)[0] : all[0];
      if (from === 'tiff' && all.length > 1) {
        const width = String(all.length).length;
        all.forEach((page, i) => { prep(page); page.write(target, keep); out[i].name = outputName(file.name, to).replace(/(\.[^.]+)$/, `-${String(i + 1).padStart(width, '0')}$1`); });
        return;
      }
      if (ANIMATED.includes(from) && all.length > 1) note = `Only the first frame of ${all.length} was kept.`;
      prep(img); img.write(target, keep);
    }
  });
  return { files: out, note };
}

/* ---------- audio, video, subtitles ---------- */
const ffmpeg = once(async () => {
  const { default: create } = await import(LIB.ffmpeg);
  return create({ wasmBinary: await download(LIB.ffmpegWasm) });
});
async function media(file, from, to) {
  // ffmpeg only takes subtitles in UTF-8.
  if (describe(file.name).kind === 'subtitle') file = new File([await textOf(file)], file.name);
  const ff = await ffmpeg(), dir = '/in', input = `${dir}/file.${from}`, output = `/out.${to}`;
  let log = [];
  ff.setLogger(({ message }) => log.push(message));
  ff.setProgress(({ progress: p }) => { if (p >= 0 && p <= 1) progress('converting', p); });
  const run = (...args) => { try { ff.exec('-hide_banner', ...args); return ff.ret; } finally { ff.reset(); } };
  // Mounting reads the file from disk as needed instead of copying it into memory.
  ff.FS.mkdir(dir);
  ff.FS.mount(ff.FS.filesystems.WORKERFS, { blobs: [{ name: `file.${from}`, data: file }] }, dir);
  try {
    run('-i', input);
    const about = log.join('\n'); log = [];
    if (!/Stream #/.test(about)) throw new Error('This file could not be read as audio or video.');
    const tracks = (about.match(/Stream #.*Audio:/g) || []).length, sound = tracks > 0, picture = videoArgs(to).includes('-c:v'), every = ['mp4', 'mov', 'mkv'].includes(to);
    const notes = [];
    if (tracks > 1 && !every && to !== 'gif') notes.push(`Only one of ${tracks} sound tracks was kept.`);
    if (picture && /Stream #.*Subtitle:/.test(about)) notes.push('Subtitles were left out.');
    if (!/Stream #.*Video:/.test(about) && picture) throw new Error('This file has no picture to convert.');
    if (videoArgs(to).includes('-vn') && !sound) throw new Error('This video has no sound.');
    // H.264 and AAC only need a new container: seconds instead of minutes, and no quality lost.
    const maps = every ? ['-map', '0:v:0', '-map', '0:a?'] : [];
    const same = every && /Video: h264.*yuv420p[,(]/.test(about) && (about.match(/Audio: aac/g) || []).length === tracks;
    let code = same ? run('-i', input, ...maps, '-c', 'copy', ...(to === 'mp4' ? ['-movflags', '+faststart'] : []), output) : 1;
    if (code !== 0) { log = []; code = run('-i', input, ...maps, ...videoArgs(to), output); }
    if (code !== 0) throw new Error(`The conversion failed: ${log.filter(l => /error|invalid|unsupported|not /i.test(l)).pop() || `code ${code}`}`);
    return { files: [{ data: ff.FS.readFile(output) }], note: notes.join(' ') || undefined };
  } finally {
    ff.FS.unmount(dir); ff.FS.rmdir(dir);
    try { ff.FS.unlink(output); } catch { /* it was never written */ }
  }
}

/* ---------- documents ---------- */
const pandoc = once(async () => (await import(LIB.pandoc)).createPandocInstance((await download(LIB.pandocWasm)).buffer));
const READER = { md: 'markdown', tex: 'latex', typ: 'typst', txt: 'html' };
const WRITER = { md: 'gfm', tex: 'latex', typ: 'typst', txt: 'plain', pdf: 'html', epub: 'epub3' };
const htmlEsc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Plain text keeps its line breaks and is never read as Markdown.
const textAsHtml = t => t.replace(/\r\n?/g, '\n').split(/\n{2,}/).map(p => `<p>${htmlEsc(p).replace(/\n/g, '<br>')}</p>`).join('\n');
async function document(file, from, to) {
  const P = await pandoc(), input = `input.${from}`, output = to === 'pdf' ? 'print.html' : `output.${to}`;
  progress('converting');
  const options = {
    from: READER[from] || from, to: WRITER[to] || to, standalone: true, 'input-files': [input], 'output-file': output, variables: { pagetitle: htmlEsc(outputName(file.name, '').replace(/\.$/, '')) },
  };
  if (options.to === 'html') options['embed-resources'] = true;
  if (['md', 'tex', 'rst', 'org', 'typ'].includes(to)) options['extract-media'] = 'media';
  const res = await P.convert(options, null, { [input]: from === 'txt' ? new Blob([textAsHtml(await textOf(file))]) : file });
  const made = res.files[output];
  if (!made) throw new Error(`The document could not be converted${res.stderr ? `: ${res.stderr.trim().split('\n')[0]}` : '.'}`);
  const missing = res.warnings.filter(w => w.type === 'CouldNotFetchResource').length;
  const note = missing ? `${missing} linked picture${missing > 1 ? 's were' : ' was'} not in the file and ${missing > 1 ? 'are' : 'is'} left out.` : undefined;
  if (to === 'pdf') return { print: await made.text(), note };
  const files = [{ data: await bytesOf(made) }];
  for (const [name, blob] of Object.entries(res.mediaFiles || {})) files.push({ name: name.startsWith('media/') ? name : `media/${name}`, data: await bytesOf(blob) });
  return { files, note };
}

/* ---------- spreadsheets and data ---------- */
const sheetjs = once(() => import(LIB.sheetjs));
const plain = v => JSON.parse(JSON.stringify(v));
const noNulls = v => (Array.isArray(v) ? v.filter(x => x !== null).map(noNulls)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== null).map(([k, x]) => [k, noNulls(x)])) : v);

const parseLine = l => parseJson(l);
const hasNull = v => v === null || (typeof v === 'object' && Object.values(v).some(hasNull));
async function parseData(text, from) {
  if (from === 'json') return parseJson(text);
  if (from === 'jsonl') return text.split('\n').filter(l => l.trim()).map(parseLine);
  if (from === 'toml') return plain((await import(LIB.toml)).parse(text));
  if (from === 'yaml') { const docs = (await import(LIB.yaml)).loadAll(text); return plain(docs.length === 1 ? docs[0] : docs); }
  const { XMLParser, XMLValidator } = await import(LIB.xml), ok = XMLValidator.validate(text);
  if (ok !== true) throw new Error(`Not valid XML, line ${ok.err.line}: ${ok.err.msg}`);
  const data = typed(new XMLParser({ ignoreAttributes: false, parseTagValue: false }).parse(text));
  delete data['?xml'];
  return data;
}
async function printData(data, to) {
  if (to === 'json') return JSON.stringify(data, null, 2) + '\n';
  if (to === 'yaml') return (await import(LIB.yaml)).dump(data);
  if (to === 'toml') return (await import(LIB.toml)).stringify(noNulls(data && typeof data === 'object' && !Array.isArray(data) ? data : { rows: data })) + '\n';
  return objectToXml(data);
}
async function sheet(file, from, to) {
  const isData = ['json', 'jsonl', 'yaml', 'toml', 'xml'].includes(from), wantsData = ['json', 'yaml', 'toml', 'xml'].includes(to);
  const written = async data => ({ files: [{ data: await printData(data, to) }], note: to === 'toml' && hasNull(data) ? 'TOML has no empty values, so those were left out.' : undefined });
  if (isData && wantsData) return written(await parseData(await textOf(file), from));
  const X = await sheetjs();
  let book;
  if (isData) {
    book = X.utils.book_new();
    X.utils.book_append_sheet(book, X.utils.json_to_sheet(rowsOf(await parseData(await textOf(file), from))), 'Sheet1');
  } else if (from === 'csv' || from === 'tsv') {
    // Read as text, then make numbers only of what survives it: 007 and 1-2 stay as typed.
    book = X.read(await textOf(file), { type: 'string', raw: true, ...(from === 'tsv' ? { FS: '\t' } : {}) });
    for (const c of Object.values(book.Sheets[book.SheetNames[0]])) if (c?.t === 's' && typeof number(c.v) === 'number') { c.t = 'n'; c.v = number(c.v); delete c.w; }
  } else book = X.read(await bytesOf(file), { cellDates: true, dense: false });

  if (wantsData) {
    const all = book.SheetNames.map(n => [n, plain(X.utils.sheet_to_json(book.Sheets[n], { defval: null, UTC: true }))]);
    return written(all.length === 1 ? all[0][1] : Object.fromEntries(all));
  }
  const used = new Set();
  const safe = n => { const base = n.replace(/[\\/:*?"<>|]/g, '_'); let name = base; for (let i = 2; used.has(name.toLowerCase()); i++) name = `${base} (${i})`; used.add(name.toLowerCase()); return name; };
  if (['csv', 'tsv', 'html'].includes(to)) {
    const print = ws => (to === 'html' ? X.utils.sheet_to_html(ws) : X.utils.sheet_to_csv(ws, { FS: to === 'tsv' ? '\t' : ',' }));
    if (book.SheetNames.length === 1) return [{ data: print(book.Sheets[book.SheetNames[0]]) }];
    return book.SheetNames.map(n => ({ name: `${safe(n)}.${to}`, data: print(book.Sheets[n]) }));
  }
  return [{ data: new Uint8Array(X.write(book, { type: 'array', bookType: to })) }];
}

/* ---------- archives ---------- */
const sevenZipWasm = once(() => download(LIB.sevenZipWasm));
async function sevenZip() {
  const [{ default: create }, wasmBinary] = [await import(LIB.sevenZip), await sevenZipWasm()];
  const log = [], z = await create({ wasmBinary, print: s => log.push(s), printErr: s => log.push(s) });
  const run = (...args) => {
    log.length = 0;
    const code = z.callMain(args);
    if (code > 1) throw new Error(/password/i.test(log.join()) ? 'This archive has a password, so it can\'t be opened here.' : `The archive could not be read${log.find(l => /^ERROR/.test(l)) ? `: ${log.find(l => /^ERROR/.test(l))}` : '.'}`);
  };
  return { FS: z.FS, run };
}
function pack({ FS, run }, dir, to) {
  FS.chdir(dir);
  const type = to === 'tgz' ? 'tar' : to;
  run('a', `-t${type}`, '-r', `/packed.${type}`, '*');
  if (to === 'tgz') run('a', '-tgzip', '/packed.tgz', '/packed.tar');
  return FS.readFile(`/packed.${to}`);
}
async function archive(file, from, to) {
  const z = await sevenZip(), { FS, run } = z;
  progress('converting');
  FS.mkdir('/work');
  if (describe(file.name).kind === 'other') FS.writeFile(`/work/${file.name.replace(/\//g, '_')}`, await bytesOf(file));
  else {
    FS.writeFile(`/input.${from}`, await bytesOf(file));
    run('x', `/input.${from}`, '-o/work', '-y', '-p');
    FS.unlink(`/input.${from}`);
    // tar.gz and friends are a tar inside a compressed file.
    const inside = FS.readdir('/work').filter(n => n !== '.' && n !== '..');
    if (['tgz', 'tbz2', 'txz', 'tzst'].includes(from) && inside.length === 1) {
      FS.rename(`/work/${inside[0]}`, '/inner.tar');
      run('x', '/inner.tar', '-o/work', '-y');
      FS.unlink('/inner.tar');
    }
  }
  return [{ data: pack(z, '/work', to) }];
}
async function zip(files) {
  const z = await sevenZip();
  z.FS.mkdir('/work');
  for (const f of files) {
    const path = `/work/${f.name}`;
    z.FS.mkdirTree(path.slice(0, path.lastIndexOf('/')));
    z.FS.writeFile(path, f.data);
  }
  return pack(z, '/work', 'zip');
}

/* ---------- jobs ---------- */
const ENGINES = { image, media, document, sheet, archive };
onmessage = async ({ data: m }) => {
  job = m.id;
  try {
    if (m.files) { postMessage({ id: m.id, name: m.name, data: await zip(m.files) }); return; }
    const { file, to, engine } = m, from = m.from || describe(file.name).ext;
    progress('loading converter');
    const res = await ENGINES[engine](file, from, to);
    if (res.print) { postMessage({ id: m.id, print: res.print, note: res.note }); return; }
    const files = res.files || res;
    const single = files.length === 1, name = outputName(file.name, single ? to : 'zip');
    files.forEach(f => { f.name ??= outputName(file.name, to); });
    postMessage({ id: m.id, name, note: res.note, data: single ? files[0].data : await zip(files) });
  } catch (e) {
    // A crashed engine can't be reused, so the page starts a new worker.
    postMessage({ id: m.id, error: e?.message || String(e), crashed: e instanceof WebAssembly.RuntimeError || e instanceof RangeError || /out of memory|aborted/i.test(e?.message) });
  }
};
