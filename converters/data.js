// Small pure helpers for the worker: tables, XML and ffmpeg arguments.
const isObj = v => v !== null && typeof v === 'object';
const cell = v => (isObj(v) && !(v instanceof Date) ? JSON.stringify(v) : v);
const row = v => (isObj(v) && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, cell(x)])) : { value: cell(v) });

// Turns text into a number or true/false only if it would print back the same: 02134, 1.10 and 20 digit ids stay text.
export const number = s => (s !== '' && Number.isFinite(Number(s)) && String(Number(s)) === s ? Number(s) : s);
export function typed(v) {
  if (Array.isArray(v)) return v.map(typed);
  if (isObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k.startsWith('@_') ? x : typed(x)]));
  return v === 'true' ? true : v === 'false' ? false : typeof v === 'string' ? number(v) : v;
}
// Whole numbers too big for JavaScript become text instead of a nearby number.
export const parseJson = text => JSON.parse(text, (k, v, ctx) => (typeof v === 'number' && ctx?.source && /^-?\d+$/.test(ctx.source) && !Number.isSafeInteger(v) ? ctx.source : v));

// Any parsed data as table rows: a list is its rows, wrappers around a single list are unwrapped, one object is one row.
export function rowsOf(data) {
  if (Array.isArray(data)) return data.map(row);
  if (isObj(data)) {
    const values = Object.values(data);
    if (values.length === 1 && isObj(values[0])) return rowsOf(values[0]);
  }
  return [row(data)];
}

const esc = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tagName = k => { const t = k.replace(/[^\p{L}\p{N}_.-]/gu, '_'); return /^[\p{L}_]/u.test(t) ? t : '_' + t; };

// Keys that start with @_ are attributes and #text is the element's own text, as fast-xml-parser reads them.
export function objectToXml(data) {
  const node = (name, v, pad) => {
    if (Array.isArray(v)) return v.length ? v.map(x => node(name, Array.isArray(x) ? { item: x } : x, pad)).join('') : `${pad}<${tagName(name)}/>\n`;
    const tag = tagName(name);
    if (v === null || v === undefined || v === '') return `${pad}<${tag}/>\n`;
    if (!isObj(v)) return `${pad}<${tag}>${esc(v)}</${tag}>\n`;
    const attrs = Object.entries(v).filter(([k]) => k.startsWith('@_')).map(([k, x]) => ` ${tagName(k.slice(2))}="${esc(x)}"`).join('');
    const kids = Object.entries(v).filter(([k]) => !k.startsWith('@_') && k !== '#text');
    const text = '#text' in v ? esc(v['#text']) : '';
    if (!kids.length) return text ? `${pad}<${tag}${attrs}>${text}</${tag}>\n` : `${pad}<${tag}${attrs}/>\n`;
    return `${pad}<${tag}${attrs}>${text}\n${kids.map(([k, x]) => node(k, x, pad + '  ')).join('')}${pad}</${tag}>\n`;
  };
  const keys = isObj(data) && !Array.isArray(data) ? Object.keys(data) : [];
  const single = keys.length === 1 && !Array.isArray(data[keys[0]]) && !keys[0].startsWith('@_') && keys[0] !== '#text';
  const body = single ? node(keys[0], data[keys[0]], '') : node('root', Array.isArray(data) ? { item: data } : data, '');
  return '<?xml version="1.0" encoding="UTF-8"?>\n' + body;
}

// H.264 and WMV need even sizes.
const EVEN = ['-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2'];
const X264 = [...EVEN, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k'];
const ARGS = {
  mp4: [...X264, '-movflags', '+faststart'], mov: X264, mkv: X264,
  webm: ['-c:v', 'libvpx', '-crf', '10', '-b:v', '2M', '-deadline', 'realtime', '-cpu-used', '5', '-c:a', 'libopus'],
  avi: ['-c:v', 'mpeg4', '-q:v', '4', '-c:a', 'libmp3lame'], wmv: [...EVEN, '-c:v', 'wmv2', '-q:v', '4', '-c:a', 'wmav2'],
  flv: ['-c:v', 'flv', '-q:v', '4', '-c:a', 'libmp3lame', '-ar', '44100'], mpg: ['-c:v', 'mpeg2video', '-q:v', '4', '-r', '30', '-c:a', 'mp2'],
  ogv: ['-c:v', 'libtheora', '-q:v', '7', '-c:a', 'libvorbis'],
  gif: ['-filter_complex', "fps=12,scale='min(480,iw)':-2:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse"],
  mp3: ['-vn', '-c:a', 'libmp3lame', '-q:a', '2'], wav: ['-vn', '-c:a', 'pcm_s16le'], m4a: ['-vn', '-c:a', 'aac', '-b:a', '192k'], aac: ['-vn', '-c:a', 'aac', '-b:a', '192k'],
  ogg: ['-vn', '-c:a', 'libvorbis', '-q:a', '6'], flac: ['-vn', '-c:a', 'flac'], opus: ['-vn', '-c:a', 'libopus', '-b:a', '128k'], aiff: ['-vn', '-c:a', 'pcm_s16be'],
  wma: ['-vn', '-c:a', 'wmav2', '-b:a', '192k'], ac3: ['-vn', '-c:a', 'ac3', '-b:a', '384k'],
  srt: [], vtt: [], ass: [],
};
export function videoArgs(ext) {
  if (!ARGS[ext]) throw new Error(`No media settings for ${ext}`);
  return ARGS[ext];
}
