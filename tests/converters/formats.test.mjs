// Which formats are offered for which file, and the text-data conversions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { describe, outputName, KINDS } from '../../converters/formats.js';
import { rowsOf, objectToXml, videoArgs, parseJson, typed } from '../../converters/data.js';

const outs = name => describe(name).outputs.map(o => o.ext);

test('each kind of file offers sensible outputs', () => {
  for (const [name, kind, ...some] of [
    ['photo.HEIC', 'image', 'jpg', 'png', 'webp', 'pdf'],
    ['logo.svg', 'image', 'png', 'ico'],
    ['clip.mov', 'video', 'mp4', 'webm', 'gif', 'mp3'],
    ['song.flac', 'audio', 'mp3', 'wav', 'm4a'],
    ['notes.md', 'document', 'docx', 'html', 'epub', 'pdf'],
    ['report.pdf', 'pdf', 'png', 'jpg', 'txt'],
    ['book.xlsx', 'spreadsheet', 'csv', 'ods', 'json'],
    ['table.csv', 'spreadsheet', 'xlsx', 'json', 'yaml'],
    ['config.toml', 'data', 'json', 'yaml', 'xml'],
    ['backup.tar.gz', 'archive', 'zip', '7z'],
    ['old.rar', 'archive', 'zip'],
    ['film.srt', 'subtitle', 'vtt'],
  ]) {
    assert.equal(describe(name).kind, kind, name);
    for (const ext of some) assert.ok(outs(name).includes(ext), `${name} should offer ${ext}`);
  }
});

test('a file is never offered its own format, and every output has an engine', () => {
  for (const k of KINDS) for (const ext of k.inputs) {
    const d = describe('x.' + ext);
    assert.ok(d.outputs.length > 0, ext);
    assert.ok(!d.outputs.some(o => o.ext === d.ext), `${ext} offers itself`);
    assert.equal(new Set(d.outputs.map(o => o.ext)).size, d.outputs.length, `${ext} offers a duplicate`);
    for (const o of d.outputs) assert.ok(o.engine, `${ext} to ${o.ext}`);
  }
});

test('jpeg and jpg, tif and tiff are the same format', () => {
  assert.ok(!outs('a.jpeg').includes('jpg'));
  assert.ok(!outs('a.tif').includes('tiff'));
});

test('m4v and mpeg files can become plain mp4 and mpg', () => {
  assert.ok(outs('a.m4v').includes('mp4'));
  assert.ok(outs('a.mpeg').includes('mpg'));
});

test('an unknown type can still be packed into an archive', () => {
  assert.equal(describe('thing.zzz').kind, 'other');
  assert.ok(outs('thing.zzz').includes('zip'));
  assert.ok(outs('Makefile').includes('zip'));
});

test('output names keep the base name', () => {
  assert.equal(outputName('my.photo.png', 'jpg'), 'my.photo.jpg');
  assert.equal(outputName('backup.tar.gz', 'zip'), 'backup.zip');
  assert.equal(outputName('Makefile', 'zip'), 'Makefile.zip');
  assert.equal(outputName('.env', 'zip'), '.env.zip');
});

test('data becomes table rows', () => {
  assert.deepEqual(rowsOf([{ a: 1 }, { b: 2 }]), [{ a: 1 }, { b: 2 }]);
  assert.deepEqual(rowsOf({ a: 1, b: { c: 2 } }), [{ a: 1, b: '{"c":2}' }]);
  assert.deepEqual(rowsOf([1, 2]), [{ value: 1 }, { value: 2 }]);
  assert.deepEqual(rowsOf({ rows: { row: [{ a: 1 }, { a: 2 }] } }), [{ a: 1 }, { a: 2 }]);
});

test('objects become well formed XML, whatever the keys and values', () => {
  const xml = objectToXml({ 'a key': '<&>', '1st': true, list: [1, 2], none: null });
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<root>/);
  assert.match(xml, /<a_key>&lt;&amp;&gt;<\/a_key>/);
  assert.match(xml, /<_1st>true<\/_1st>/);
  assert.match(xml, /<list>1<\/list>\s*<list>2<\/list>/);
  assert.match(objectToXml({ a: [[1, 2], [3]], b: [] }), /<a>\s*<item>1<\/item>\s*<item>2<\/item>\s*<\/a>\s*<a>\s*<item>3<\/item>\s*<\/a>\s*<b\/>/);
  assert.match(objectToXml([{ a: 1 }]), /<root>\s*<item>\s*<a>1<\/a>/);
});

test('values that a number would change stay as text', () => {
  assert.deepEqual(parseJson('{"id":9007199254740993,"n":12,"x":1.5}'), { id: '9007199254740993', n: 12, x: 1.5 });
  assert.deepEqual(typed({ zip: '02134', v: '1.10', n: '7', t: 'true', l: ['1', 'a'] }), { zip: '02134', v: '1.10', n: 7, t: true, l: [1, 'a'] });
});

test('video arguments give even sizes for h264 and drop the picture for audio', () => {
  assert.ok(videoArgs('mp4').join(' ').includes('trunc(iw/2)*2'));
  assert.ok(videoArgs('mp3').includes('-vn'));
  assert.throws(() => videoArgs('nope'));
});
