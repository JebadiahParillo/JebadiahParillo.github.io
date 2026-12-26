// Real conversions in a real browser: every output of every kind, then back again.
// Needs Playwright and a network connection (the converters load from CDNs):
//   npm install --no-save playwright && node tests/converters/e2e.mjs [image|media|video|document|sheet|archive|pdf|ui ...]
// Uses Edge on Windows; set PW_CHANNEL=chrome, or PW_CHANNEL= for Playwright's own Chromium.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg' };
const server = http.createServer(async (req, res) => {
  try {
    const path = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    const body = await readFile(path);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end(); }
}).listen(0);
const base = `http://localhost:${server.address().port}`;
const channel = process.env.PW_CHANNEL ?? (process.platform === 'win32' ? 'msedge' : '');
const browser = await chromium.launch({ ...(channel && { channel }) });
const context = await browser.newContext({ acceptDownloads: true, reducedMotion: 'reduce' });

// Runs in the page. `tryAll` converts and records; the helpers read results back.
const helpers = () => {
  window.T = { rows: [] };
  T.app = import('/converters/app.js'); T.formats = import('/converters/formats.js');
  T.text = d => (typeof d === 'string' ? d : new TextDecoder().decode(d));
  T.conv = async (name, data, to) => (await T.app).convert(data instanceof File ? data : new File([data], name), to);
  T.ok = async (label, fn) => { const t = performance.now(); try { const note = await fn(); T.rows.push({ ok: true, label, note: note || '', ms: Math.round(performance.now() - t) }); } catch (e) { T.rows.push({ ok: false, label, note: String(e.message || e), ms: Math.round(performance.now() - t) }); } };
  T.is = (cond, msg) => { if (!cond) throw new Error(msg); };
  T.outs = async name => (await T.formats).describe(name).outputs.map(o => o.ext);
  T.png = (w = 300, h = 200) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#c03030'; g.fillRect(0, 0, w, h / 2); return new Promise(d => c.toBlob(d)); };
  T.pixels = async d => { const b = await createImageBitmap(new Blob([d], { type: 'image/png' })); const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d'); g.drawImage(b, 0, 0); return { w: b.width, h: b.height, top: [...g.getImageData(b.width / 2, b.height / 4, 1, 1).data], bottom: [...g.getImageData(b.width / 2, b.height * 3 / 4, 1, 1).data] }; };
  T.wav = (sec = 1) => { const n = 44100 * sec, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 44100, true); v.setUint32(28, 88200, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.sin(i / 16) * 12000, true); return b; };
  T.media = (tag, type, d) => new Promise((done, fail) => { const m = document.createElement(tag); m.preload = 'auto'; m.onloadeddata = () => done({ sec: m.duration, w: m.videoWidth, h: m.videoHeight }); m.onerror = () => fail(new Error(`does not play as ${type}`)); m.src = URL.createObjectURL(new Blob([d], { type })); });
};

const GROUPS = {
  image: async () => {
    const png = await T.png();
    for (const to of await T.outs('a.png')) await T.ok(`png > ${to} > png`, async () => {
      const r = await T.conv('a.png', png, to), back = await T.conv(r.name, r.data, 'png');
      if (to === 'pdf') return `${r.data.length} bytes`;
      const p = await T.pixels(back.data), W = to === 'ico' ? 256 : 300;
      T.is(p.w === W, `width ${p.w}`);
      T.is(Math.abs(p.top[0] - 192) < 14 && Math.abs(p.top[1] - 48) < 14, `top is ${p.top}`);
      if (['jpg', 'bmp'].includes(to)) T.is(p.bottom[0] > 245 && p.bottom[3] === 255, `clear areas became ${p.bottom}, not white`);
      else if (to !== 'jp2') T.is(p.bottom[3] === 0, `transparency was lost: ${p.bottom}`);
    });
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20"><rect width="30" height="10" fill="#c03030"/></svg>';
    await T.ok('svg > png', async () => { const p = await T.pixels((await T.conv('a.svg', svg, 'png')).data); T.is(p.top[0] === 192 && p.w >= 1000, JSON.stringify(p)); });
    await T.ok('svg > webp', async () => { T.is(T.text((await T.conv('a.svg', svg, 'webp')).data.slice(8, 12)) === 'WEBP', 'not webp'); });
    await T.ok('broken png gives an error', async () => { let m; try { await T.conv('a.png', 'nope', 'jpg'); } catch (e) { m = e.message; } T.is(m, 'no error'); return m; });
    await T.ok('and the converter still works after it', async () => { await T.conv('a.png', png, 'jpg'); });
  },
  media: async () => {
    for (const to of await T.outs('a.wav')) await T.ok(`wav > ${to} > wav`, async () => {
      const r = await T.conv('a.wav', T.wav(), to), back = await T.conv(r.name, r.data, 'wav'), m = await T.media('audio', 'audio/wav', back.data);
      T.is(Math.abs(m.sec - 1) < 0.15, `length ${m.sec}`);
    });
    const srt = '1\n00:00:01,000 --> 00:00:02,000\nHello\n';
    await T.ok('old subtitles with accents survive', async () => { const r = await T.conv('a.srt', new Uint8Array([...srt.replace('Hello', 'Caf\u00e9')].map(c => c.charCodeAt(0))), 'vtt'); T.is(T.text(r.data).includes('Caf\u00e9'), T.text(r.data)); });
    for (const to of await T.outs('a.srt')) await T.ok(`srt > ${to} > srt`, async () => { const r = await T.conv('a.srt', srt, to); T.is(T.text((await T.conv(r.name, r.data, 'srt')).data).includes('Hello'), 'text lost'); });
    await T.ok('sound to video is refused clearly', async () => { let m; try { await T.conv('a.mp4', T.wav(), 'webm'); } catch (e) { m = e.message; } T.is(/no picture/.test(m), m); return m; });
  },
  video: async () => {
    // One second of odd-sized, uncompressed colour with a tone, as an AVI written by hand.
    const W = 161, H = 121, FPS = 10, row = (W * 3 + 3) & ~3, u4 = (...v) => new Uint8Array(new Uint32Array(v).buffer), u2 = (...v) => new Uint8Array(new Uint16Array(v).buffer), t = x => new TextEncoder().encode(x);
    const join = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of p) { o.set(x, at); at += x.length; } return o; };
    const chunk = (id, ...p) => { const b = join(...p); return join(t(id), u4(b.length), b, new Uint8Array(b.length % 2)); }, group = (id, ...p) => chunk('LIST', t(id), ...p);
    const strh = (type, scale, rate, count, sample) => chunk('strh', t(type), u4(0, 0, 0, 0, scale, rate, 0, count, row * H, 0xffffffff, sample), u2(0, 0, W, H));
    const pcm = new Uint8Array(T.wav()).slice(44), step = pcm.length / FPS;
    const frames = Array.from({ length: FPS }, (_, n) => join(chunk('00db', new Uint8Array(row * H).fill(20 + n * 20)), ...['01wb', '02wb'].map(id => chunk(id, pcm.slice(n * step, (n + 1) * step)))));
    const avi = chunk('RIFF', t('AVI '), group('hdrl', chunk('avih', u4(1e6 / FPS, 0, 0, 0x100, FPS, 0, 3, row * H, W, H, 0, 0, 0, 0)),
      group('strl', strh('vids', 1, FPS, FPS, 0), chunk('strf', u4(40, W, H), u2(1, 24), u4(0, row * H, 0, 0, 0, 0))),
      ...[1, 2].flatMap(() => [group('strl', strh('auds', 1, 44100, 44100, 2), chunk('strf', u2(1, 1), u4(44100, 88200), u2(2, 16)))])), group('movi', ...frames));
    let mp4;
    for (const to of (await T.outs('a.avi'))) await T.ok(`avi > ${to}`, async () => {
      const r = await T.conv('a.avi', avi, to); T.is(r.data.length > 200, 'empty');
      if (to === 'mp4') { mp4 = r.data; const m = await T.media('video', 'video/mp4', mp4); T.is(m.w === 160 && m.h === 120, JSON.stringify(m)); T.is(T.text(mp4).split('soun').length === 3 && !r.note, 'the second sound track is gone'); }
      if (to === 'webm') T.is(/one of 2/i.test(r.note), 'the dropped sound track is not mentioned');
      if (to === 'gif') T.is(T.text(r.data.slice(0, 3)) === 'GIF', 'not a gif');
      if (!['mp4', 'gif'].includes(to) && (await T.outs(r.name)).includes('mp4')) await T.media('video', 'video/mp4', (await T.conv(r.name, r.data, 'mp4')).data);
      return `${r.data.length} bytes`;
    });
    await T.ok('mp4 > webm plays', async () => { await T.media('video', 'video/webm', (await T.conv('a.mp4', mp4, 'webm')).data); });
    await T.ok('mp4 > mov copies the picture instead of redoing it', async () => { const r = await T.conv('a.mp4', mp4, 'mov'); T.is(Math.abs(r.data.length - mp4.length) < 3000, `${mp4.length} to ${r.data.length}`); });
    await T.ok('several pages or frames are kept or mentioned', async () => { const gif = await T.conv('a.mp4', mp4, 'gif'), still = await T.conv('a.gif', gif.data, 'png'); T.is(/first frame/.test(still.note), 'no note'); const tiff = await T.conv('a.gif', gif.data, 'tiff'), pages = await T.conv('a.tiff', tiff.data, 'png'); T.is(pages.name === 'a.zip' && T.text(pages.data).includes('a-02.png'), pages.name); });
    await T.ok('gif > mp4', async () => { const gif = await T.conv('a.mp4', mp4, 'gif'); await T.media('video', 'video/mp4', (await T.conv('a.gif', gif.data, 'mp4')).data); });
  },
  document: async () => {
    const dataUrl = await new Promise(async d => { const f = new FileReader(); f.onload = () => d(f.result); f.readAsDataURL(await T.png(20, 20)); });
    const md = `# Title é\n\nSome **bold** text.\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n![pic](${dataUrl})\n`;
    for (const to of await T.outs('a.md')) await T.ok(`md > ${to}${to === 'pdf' ? '' : ' > html'}`, async () => {
      const r = await T.conv('a.md', md, to);
      if (to === 'pdf') { T.is(r.print.includes('Title é') && r.print.includes('data:image/png'), 'print page is incomplete'); return; }
      if (to === 'html') { T.is(T.text(r.data).includes('<strong>bold</strong>'), 'no bold'); return; }
      if (r.name.endsWith('.zip')) { const t = T.text((await T.conv(r.name, r.data, 'tar')).data); T.is(t.includes('bold') && t.includes('media/'), 'text or picture lost'); return r.name; }
      if (!(await T.outs(r.name)).includes('html')) return 'write only';
      const html = T.text((await T.conv(r.name, r.data, 'html')).data); T.is(html.includes('Title') && html.includes('bold'), 'text lost');
    });
    await T.ok('docx with a picture > md brings the picture', async () => { const d = await T.conv('a.md', md, 'docx'), r = await T.conv('a.docx', d.data, 'md'); T.is(r.name === 'a.zip', r.name); });
    await T.ok('txt keeps lines and is not read as markdown', async () => { const h = T.text((await T.conv('a.txt', '# not a title\n<b>\nline', 'html')).data); T.is(!h.includes('<h1') && h.includes('&lt;b&gt;') && /<br\s*\/?>/.test(h), 'changed'); });
    await T.ok('missing picture gives a note', async () => { const r = await T.conv('a.md', '![x](nowhere.png)', 'docx'); T.is(r.note, 'no note'); return r.note; });
  },
  sheet: async () => {
    const csv = 'id,name,n\n007,Zoë,1.5\n1-2,"a,b",3\n';
    for (const to of await T.outs('a.csv')) await T.ok(`csv > ${to}`, async () => {
      const r = await T.conv('a.csv', csv, to);
      if (!['html', 'toml', 'xml', 'yaml', 'json'].includes(to)) { const back = T.text((await T.conv(r.name, r.data, to === 'tsv' ? 'csv' : 'csv')).data); T.is(back.trim() === csv.trim(), JSON.stringify(back)); }
      else T.is(T.text(r.data).includes('007') && T.text(r.data).includes('Zoë'), T.text(r.data));
    });
    await T.ok('csv numbers are numbers', async () => { const j = JSON.parse(T.text((await T.conv('a.csv', csv, 'json')).data)); T.is(j[0].id === '007' && j[0].n === 1.5 && j[1].id === '1-2', JSON.stringify(j)); });
    const json = '{"a":{"b":[1,2],"c":null,"d":"x"},"t":true}';
    for (const to of await T.outs('a.json')) await T.ok(`json > ${to}`, async () => { const r = await T.conv('a.json', json, to); if (to === 'yaml') T.is(T.text((await T.conv('a.yaml', r.data, 'json')).data).replace(/\s/g, '') === json, 'changed'); if (to === 'toml' || to === 'xml') { const j = T.text((await T.conv(r.name, r.data, 'json')).data).replace(/\s/g, ''); T.is(j === (to === 'toml' ? '{"t":true,"a":{"b":[1,2],"d":"x"}}' : '{"root":{"a":{"b":[1,2],"c":"","d":"x"},"t":true}}'), j); } if (to === 'toml') { T.is(r.note, 'the lost null is not mentioned'); return r.note; } });
    await T.ok('xml keeps leading zeros', async () => { const j = T.text((await T.conv('a.xml', '<r><z>02134</z><n>5</n></r>', 'json')).data); T.is(j.includes('"02134"') && j.includes('"n": 5'), j); });
    await T.ok('xml attributes survive', async () => { const x = T.text((await T.conv('a.json', T.text((await T.conv('a.xml', '<r><i k="1">t</i><i k="2"/></r>', 'json')).data), 'xml')).data); T.is(/<i k="1">t<\/i>\s*<i k="2"\/>/.test(x), x); });
    await T.ok('bad json gives an error', async () => { let m; try { await T.conv('a.json', '{', 'yaml'); } catch (e) { m = e.message; } T.is(m, 'no error'); return m; });
    await T.ok('several sheets become one csv each', async () => {
      const X = await import('https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs'), b = X.utils.book_new();
      for (const n of ['One', 'Two', 'x<y', 'x>y']) X.utils.book_append_sheet(b, X.utils.aoa_to_sheet([[n, new Date(Date.UTC(2026, 0, 2))]], { UTC: true }), n);
      const x = new Uint8Array(X.write(b, { type: 'array', bookType: 'xlsx' })), r = await T.conv('a.xlsx', x, 'csv'); T.is(r.name === 'a.zip', r.name); const z = T.text(r.data); T.is(z.includes('x_y.csv') && z.includes('x_y (2).csv'), 'one sheet overwrote another');
      const j = T.text((await T.conv('a.xlsx', x, 'json')).data); T.is(j.includes('Two'), j); return j.replace(/\s+/g, '');
    });
  },
  archive: async () => {
    const outs = ['zip', '7z', 'tar', 'tgz'];
    for (const to of outs) await T.ok(`file > ${to} > zip`, async () => {
      const r = await T.conv('odd name.zzz', 'hello archive', to), next = to === 'zip' ? 'tar' : 'zip', back = await T.conv(r.name, r.data, next), tar = next === 'tar' ? back : await T.conv(back.name, back.data, 'tar'), t = T.text(tar.data);
      T.is(t.includes('odd name.zzz') && t.includes('hello archive') && !t.includes('.tar'), 'content lost'); return r.name;
    });
    await T.ok('broken zip gives an error', async () => { let m; try { await T.conv('a.zip', 'nope', 'tar'); } catch (e) { m = e.message; } T.is(m, 'no error'); return m; });
  },
  pdf: async () => {
    // A two page PDF with text, written by hand.
    const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R 4 0 R]/Count 2>>', ...[5, 6].map(n => `<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents ${n} 0 R/Resources<</Font<</F 7 0 R>>>>>>`), ...['Page one', 'Page two'].map(t => { const s = `BT /F 24 Tf 40 100 Td (${t}) Tj ET`; return `<</Length ${s.length}>>stream\n${s}\nendstream`; }), '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
    let pdf = '%PDF-1.4\n'; const at = objs.map((o, i) => { const p = pdf.length; pdf += `${i + 1} 0 obj${o}endobj\n`; return p; }), x = pdf.length;
    pdf += `xref\n0 8\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 8/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
    await T.ok('pdf > txt', async () => { const t = (await T.conv('a.pdf', pdf, 'txt')).data; T.is(t.includes('Page one') && t.includes('Page two'), t); });
    for (const to of ['png', 'jpg']) await T.ok(`pdf > ${to}, zipped`, async () => { const r = await T.conv('a.pdf', pdf, to), t = T.text(r.data); T.is(r.name === 'a.zip' && t.includes(`a-1.${to}`) && t.includes(`a-2.${to}`), r.name); });
    await T.ok('pdf > docx', async () => { const r = await T.conv('a.pdf', pdf, 'docx'), h = T.text((await T.conv(r.name, r.data, 'html')).data); T.is(h.includes('Page two'), h.slice(0, 200)); });
    await T.ok('png > pdf > png', async () => { const p = await T.conv('b.png', await T.png(), 'pdf'), r = await T.conv('b.pdf', p.data, 'png'), q = await T.pixels(r.data); T.is(q.top[0] > 180 && q.bottom[0] > 245, JSON.stringify(q)); });
    await T.ok('broken pdf gives an error', async () => { let m; try { await T.conv('a.pdf', 'nope', 'txt'); } catch (e) { m = e.message; } T.is(m, 'no error'); return m; });
  },
};

// The page itself: nav, dropping in files, the queue, downloads, stopping, units, and a phone's width.
async function ui() {
  const rows = [], ok = async (label, fn) => { const t = Date.now(); try { rows.push({ ok: true, label, note: (await fn()) || '', ms: Date.now() - t }); } catch (e) { rows.push({ ok: false, label, note: e.message.split('\n')[0], ms: Date.now() - t }); } };
  const is = (c, m) => { if (!c) throw new Error(m); };
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(20000);
  await ok('home page navbar opens the converters', async () => { await page.goto(`${base}/index.html`); await page.click('header nav a:text-is("converters")'); await page.waitForURL('**/converters.html'); await page.waitForSelector('#unitCats button'); });
  const file = (name, text) => ({ name, mimeType: '', buffer: Buffer.from(text) });
  await ok('two files convert in one go and download', async () => {
    await page.setInputFiles('#fileInput', [file('a.csv', 'x,y\n1,2\n'), file('b.json', '{"k":1}')]);
    await page.locator('#files li').nth(0).locator('select').selectOption('json'); await page.locator('#files li').nth(1).locator('select').selectOption('yaml');
    await page.click('#convertAll'); await page.waitForSelector('#files li:nth-child(2) a');
    const [d] = await Promise.all([page.waitForEvent('download'), page.locator('#files li a').nth(1).click()]);
    is(d.suggestedFilename() === 'b.yaml', d.suggestedFilename()); is((await readFile(await d.path(), 'utf8')) === 'k: 1\n', 'wrong content');
  });
  await ok('a failed file says why and the next one still converts', async () => {
    await page.click('#clearFiles'); await page.setInputFiles('#fileInput', [file('bad.json', '{'), file('good.json', '[1]')]);
    for (const i of [0, 1]) await page.locator('#files li').nth(i).locator('select').selectOption('yaml');
    await page.click('#convertAll'); await page.waitForSelector('#files li:nth-child(2) a'); is(/JSON/.test(await page.locator('#files li').nth(0).innerText()), 'no reason shown');
  });
  await ok('names with markup are shown as text', async () => { await page.click('#clearFiles'); await page.setInputFiles('#fileInput', [file('<img src=x onerror=alert(1)>.csv', 'a\n1')]); is((await page.locator('#files img').count()) === 0, 'markup ran'); });
  await ok('stop, then convert again', async () => {
    await page.click('#clearFiles'); await page.setInputFiles('#fileInput', [file('n.md', '# hi')]); const li = page.locator('#files li'); await li.locator('select').selectOption('html');
    await li.getByText('convert', { exact: true }).click(); await li.getByText('stop', { exact: true }).click(); await li.getByText('Stopped.').waitFor();
    is(await li.getByText('convert', { exact: true }).isEnabled(), 'cannot retry');
  });
  await ok('stopping or removing a long PDF frees the queue', async () => {
    const n = 600, kids = Array.from({ length: n }, (_, i) => `${i + 3} 0 R`).join(' '), objs = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Kids[${kids}]/Count ${n}>>`, ...Array(n).fill('<</Type/Page/Parent 2 0 R/MediaBox[0 0 900 900]>>')];
    let pdf = '%PDF-1.4\n'; const at = objs.map((o, i) => { const p = pdf.length; pdf += `${i + 1} 0 obj${o}endobj\n`; return p; }), x = pdf.length;
    pdf += `xref\n0 ${n + 3}\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${n + 3}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
    for (const how of ['stop', 'remove', 'clear']) {
      if (await page.locator('#clearFiles').isVisible()) await page.click('#clearFiles');
      await page.setInputFiles('#fileInput', [file('long.pdf', pdf)]); await page.click('#convertAll'); await page.getByText(/reading pages/).waitFor();
      if (how === 'stop') { await page.getByText('stop', { exact: true }).click(); await page.getByText('Stopped.').waitFor({ timeout: 1000 }); } else await page.click(how === 'remove' ? 'button[aria-label="Remove long.pdf"]' : '#clearFiles');
      await page.setInputFiles('#fileInput', [file('next.csv', 'a\n1')]); await page.locator('#files li').last().getByText('convert', { exact: true }).click(); await page.locator('#files li').last().locator('a').waitFor({ timeout: 4000 });
    }
  });
  await ok('printing a document asks no other site for anything', async () => {
    // A second server counts what really arrives; blocked requests still show up in the browser's own log.
    const asked = [], other = http.createServer((q, a) => { asked.push(q.url); a.end(); }).listen(0), at = `http://localhost:${other.address().port}`;
    await page.click('#clearFiles'); await page.setInputFiles('#fileInput', [file('t.html', `<p>hi</p><img src="${at}/a.png"><div style="background:url(${at}/b.png)">x</div>`)]);
    await page.locator('#files li select').selectOption('pdf'); await page.click('#convertAll'); await page.getByText('open the print dialog').click({ timeout: 60000 }); // waits for a 63 MB download
    await page.waitForFunction(() => document.querySelector('#printFrame')?.contentDocument?.body?.innerText.includes('hi')); await page.waitForTimeout(700); other.close(); is(!asked.length, asked.join(' '));
  });
  await ok('units', async () => {
    await page.fill('#unitValue', '2'); is((await page.innerText('#unitResult')) === '50.8 mm', await page.innerText('#unitResult'));
    await page.click('#unitSwap'); is((await page.innerText('#unitResult')) === '0.07874015748 in', await page.innerText('#unitResult'));
    await page.click('#unitCats >> text=temperature'); await page.fill('#unitValue', '-40'); is((await page.innerText('#unitResult')) === '-40 °C', await page.innerText('#unitResult'));
    await page.fill('#unitValue', ''); is((await page.innerText('#unitResult')).startsWith('–'), 'blank value');
  });
  for (const p of ['index.html', 'converters.html']) for (const w of p === 'index.html' ? [768, 1280] : [320, 375, 768, 1280]) await ok(`${p} fits ${w}px`, async () => { await page.setViewportSize({ width: w, height: 800 }); await page.goto(`${base}/${p}`); if (p !== 'index.html') { await page.waitForSelector('#unitCats button'); await page.click('summary'); await page.setInputFiles('#fileInput', [file('a-very-long-file-name-that-goes-on-and-on-and-on.csv', 'a')]); } const o = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); is(o <= 0, `${o}px too wide`); });
  if (process.env.SHOTS) for (const [n, w] of [['wide', 1280], ['phone', 375]]) { await page.setViewportSize({ width: w, height: 900 }); await page.goto(`${base}/converters.html`); await page.waitForSelector('#unitCats button'); await page.setInputFiles('#fileInput', [file('report.docx', 'x'), file('clip.mov', 'x')]); await page.waitForTimeout(600); await page.screenshot({ path: join(process.env.SHOTS, `${n}.png`), fullPage: true }); }
  await ok('no script errors', async () => is(!errors.length, errors.join('; ')));
  return rows;
}

const only = process.argv.slice(2), names = [...Object.keys(GROUPS), 'ui'].filter(n => !only.length || only.includes(n));
let failed = 0;
// Each group has its own page and so its own worker; they run side by side.
await Promise.all(names.map(async name => {
  let rows;
  if (name === 'ui') rows = await ui();
  else {
    const page = await context.newPage();
    await page.goto(`${base}/converters.html`); await page.evaluate(helpers);
    const limit = new Promise(r => setTimeout(r, 240000, 'late'));
    const end = await Promise.race([page.evaluate(GROUPS[name]).catch(e => e.message), limit]);
    rows = await page.evaluate(() => T.rows); if (end) rows.push({ ok: false, label: 'group', note: end, ms: 0 });
  }
  failed += rows.filter(r => !r.ok).length;
  console.log(`\n${name}: ${rows.filter(r => r.ok).length}/${rows.length} passed\n` + rows.map(r => `  ${r.ok ? 'ok  ' : 'FAIL'} ${r.label} (${r.ms} ms) ${r.note.slice(0, 220)}`).join('\n'));
}));
await browser.close(); server.close();
console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
