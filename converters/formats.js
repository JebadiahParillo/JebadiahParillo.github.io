// What can be turned into what. Each kind lists the extensions it reads and the formats it writes;
// `engine` names the converter in worker.js (or pdf.js, for PDF pages) that does it.
const list = s => s.split(' ');
const ALIAS = {
  jpeg: 'jpg', jfif: 'jpg', jpe: 'jpg', tif: 'tiff', heif: 'heic', htm: 'html', markdown: 'md', text: 'txt', log: 'txt', yml: 'yaml', m4v: 'mp4', mpeg: 'mpg', aif: 'aiff',
  latex: 'tex', oga: 'ogg', tar_gz: 'tgz', tar_bz2: 'tbz2', tar_xz: 'txz', tar_zst: 'tzst', ndjson: 'jsonl', typst: 'typ',
};
const LABEL = { txt: 'txt (plain text)', tgz: 'tar.gz', tex: 'tex (LaTeX)', typ: 'typ (Typst)' };
const via = (engine, s) => list(s).map(ext => ({ ext, engine, label: LABEL[ext] || ext }));

const ARCHIVES = 'zip 7z tar tgz';
const IMAGES = 'jpg png webp avif gif bmp tiff ico pdf jxl jp2 psd tga';
const AUDIO = 'mp3 wav m4a ogg flac opus aac aiff wma ac3';
const VIDEO = 'mp4 webm mov mkv avi gif wmv flv mpg ogv';

export const KINDS = [
  { id: 'image', download: '16 MB',
    inputs: list('jpg jpeg jfif png webp avif gif bmp tif tiff ico cur heic heif jxl jp2 j2k psd psb tga svg xcf dds exr hdr pcx ppm pgm pbm pnm qoi sgi xbm xpm wbmp dcm dng cr2 cr3 nef arw raf orf rw2 pef srw'),
    outputs: via('image', IMAGES), also: { gif: via('media', 'mp4 webm') } },
  { id: 'video', download: '35 MB', inputs: list('mp4 m4v mov mkv webm avi wmv flv mpg mpeg ogv 3gp 3g2 ts mts m2ts vob asf f4v mxf'),
    outputs: [...via('media', VIDEO), ...via('media', AUDIO).map(o => ({ ...o, label: `${o.label} (sound only)` }))] },
  { id: 'audio', download: '35 MB', inputs: list('mp3 wav m4a ogg oga flac opus aac aif aiff wma ac3 amr caf au wv mka mp2'), outputs: via('media', AUDIO) },
  { id: 'subtitle', download: '35 MB', inputs: list('srt vtt ass ssa'), outputs: via('media', 'srt vtt ass') },
  { id: 'pdf', download: '2 MB', inputs: ['pdf'],
    outputs: [...via('pdf', 'png jpg txt'), { ext: 'docx', engine: 'pdf', label: 'docx (text only)' }] },
  { id: 'document', download: '63 MB', inputs: list('docx odt epub md markdown html htm rtf txt text log rst tex latex org ipynb textile mediawiki opml fb2 typ typst'),
    outputs: [...via('document', 'docx'), { ext: 'pdf', engine: 'document', label: 'pdf (print dialog)' }, ...via('document', 'html md txt odt epub rtf pptx tex rst org typ ipynb')] },
  { id: 'spreadsheet', download: '1 MB', inputs: list('xlsx xls xlsm xlsb ods fods csv tsv numbers dbf'), outputs: via('sheet', 'xlsx csv ods xls tsv json html yaml xml toml') },
  { id: 'data', download: '1 MB', inputs: list('json jsonl ndjson yaml yml toml xml'), outputs: via('sheet', 'json yaml toml xml csv xlsx') },
  { id: 'archive', download: '2 MB',
    inputs: list('zip 7z rar tar tar.gz tgz tar.bz2 tbz2 tar.xz txz tar.zst tzst gz bz2 xz zst lzma iso cab dmg deb rpm cpio arj lzh wim jar apk xpi'), outputs: via('archive', ARCHIVES) },
];
const OTHER = { id: 'other', download: '2 MB', outputs: via('archive', ARCHIVES) };

function split(name) {
  const m = /^(.+?)\.(tar\.(?:gz|bz2|xz|zst)|[^.]+)$/i.exec(name);
  return m ? { base: m[1], ext: m[2].toLowerCase() } : { base: name, ext: '' };
}

export function describe(name) {
  const raw = split(name).ext, ext = ALIAS[raw.replace('.', '_')] || raw;
  const kind = KINDS.find(k => k.inputs.includes(raw)) || OTHER;
  const outputs = [...kind.outputs, ...(kind.also?.[ext] || [])].filter(o => o.ext !== ext);
  return { kind: kind.id, ext, download: kind.download, outputs };
}

export function outputName(name, ext) {
  return `${split(name).base}.${ext === 'tgz' ? 'tar.gz' : ext}`;
}

const MIME = {
  jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', bmp: 'image/bmp', tiff: 'image/tiff', ico: 'image/x-icon', pdf: 'application/pdf',
  mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', flac: 'audio/flac',
  txt: 'text/plain', html: 'text/html', md: 'text/markdown', csv: 'text/csv', json: 'application/json', xml: 'application/xml', zip: 'application/zip',
};
export const mimeOf = ext => MIME[ext] || 'application/octet-stream';
