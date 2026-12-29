import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  NOTE_COUNT, NOTE_LENGTH, CAPTION_LENGTH, DESC_LENGTH,
  formatDuration, videoFiles, validateNotes, validateVideos, overBudget,
} from '../assets/js/lib/extras.js';
import { parseNotes, mergeNotes, notesModule } from '../tools/import-notes.mjs';
import { mp4Info } from '../tools/mp4-info.mjs';
import { NOTES } from '../assets/js/content/notes.js';
import { VIDEOS } from '../assets/js/content/videos.js';
import { PROJECTS } from '../assets/js/content/projects.js';
import { STRINGS } from '../assets/js/content/strings.js';
import { LANGS, translate } from '../assets/js/lib/i18n.js';

const text = (zh, en = zh, de = en) => ({ zh, en, de });
const note = (over = {}) => ({ id: 'A1', flaw: text('不足', 'flaw', 'Schwäche'), fix: text('改进', 'fix', 'Verbesserung'), ...over });
const three = () => [note({ id: 'A1' }), note({ id: 'A2' }), note({ id: 'A3' })];
const clip = (over = {}) => ({ file: 'demo-one', seconds: 35, caption: text('室内', 'Indoors', 'Innen'), ...over });
const root = new URL('../', import.meta.url);

/* ---------- formatting ---------- */

test('a running time is written as minutes and two-digit seconds', () => {
  assert.equal(formatDuration(35), '0:35');
  assert.equal(formatDuration(5), '0:05');
  assert.equal(formatDuration(60), '1:00');
  assert.equal(formatDuration(125), '2:05');
  assert.throws(() => formatDuration(29.6), /duration/i, 'the data holds whole seconds');
  assert.throws(() => formatDuration('35'), /duration/i);
});

test('a video is a pair of files named alike; the name cannot leave its folder', () => {
  assert.deepEqual(videoFiles('unicycle-outdoor-1'), { video: 'unicycle-outdoor-1.mp4', poster: 'unicycle-outdoor-1.webp' });
  for (const bad of ['', '../secret', 'a/b', 'A', 'a.mp4', 'a b', null, undefined]) {
    assert.throws(() => videoFiles(bad), /video name/i, String(bad));
  }
});

/* ---------- notes ---------- */

test('well-formed notes pass', () => {
  assert.deepEqual(validateNotes({ demo: three() }, ['demo']), []);
});

test('every project needs three to five notes', () => {
  assert.deepEqual(NOTE_COUNT, { min: 3, max: 5 });
  assert.match(validateNotes({}, ['demo']).join('\n'), /demo.*no notes/);
  assert.match(validateNotes({ demo: three().slice(0, 2) }, ['demo']).join('\n'), /demo.*2 notes.*3 to 5/);
  assert.match(validateNotes({ demo: [...three(), ...three()] }, ['demo']).join('\n'), /demo.*6 notes.*3 to 5/);
  assert.deepEqual(validateNotes({ demo: [...three(), note({ id: 'A4' }), note({ id: 'A5' })] }, ['demo']), []);
});

test('a note needs both sentences in all three languages', () => {
  const missingDe = [note({ fix: { zh: '改进', en: 'fix' } }), ...three().slice(1)];
  const errors = validateNotes({ demo: missingDe }, ['demo']);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /demo.*A1.*fix.*de/);
  assert.match(validateNotes({ demo: [note({ flaw: text('  ', 'x') }), ...three().slice(1)] }, ['demo']).join('\n'), /A1.*flaw.*zh/);
  assert.match(validateNotes({ demo: [{ id: 'A1', flaw: text('只有不足') }, ...three().slice(1)] }, ['demo']).join('\n'), /A1.*fix.*zh/);
});

test('notes for something that is not a project are reported', () => {
  assert.match(validateNotes({ demo: three(), 'wind-farm': three() }, ['demo']).join('\n'), /wind-farm.*not a project/);
});

/* ---------- videos ---------- */

test('a well-formed video list passes; a project without videos is simply absent', () => {
  assert.deepEqual(validateVideos({ demo: [clip()] }, ['demo', 'other']), []);
  assert.deepEqual(validateVideos({}, ['demo']), []);
});

test('a video needs a usable file name, whole seconds and a caption in three languages', () => {
  assert.match(validateVideos({ demo: [clip({ file: '../x' })] }, ['demo']).join('\n'), /video 1.*video name/i);
  assert.match(validateVideos({ demo: [clip({ seconds: 29.6 })] }, ['demo']).join('\n'), /video 1.*seconds/);
  assert.match(validateVideos({ demo: [clip({ seconds: 0 })] }, ['demo']).join('\n'), /seconds/);
  assert.match(validateVideos({ demo: [clip({ caption: { zh: '室内', en: 'Indoors', de: '' } })] }, ['demo']).join('\n'), /video 1.*caption.*de/);
  assert.match(validateVideos({ demo: [clip({ desc: { zh: '画面' } })] }, ['demo']).join('\n'), /desc.*en/);
  assert.deepEqual(validateVideos({ demo: [clip({ desc: text('画面', 'What is seen', 'Was zu sehen ist') })] }, ['demo']), []);
});

test('the same video twice, an empty list, or a list for a stranger are reported', () => {
  assert.match(validateVideos({ demo: [clip(), clip()] }, ['demo']).join('\n'), /demo-one.*twice/);
  assert.match(validateVideos({ demo: [] }, ['demo']).join('\n'), /demo.*empty/);
  assert.match(validateVideos({ nobody: [clip()] }, ['demo']).join('\n'), /nobody.*not a project/);
});

/* ---------- the budget of the visual spec ---------- */

test('texts over the budget of the visual spec (§9.2) are listed, not refused', () => {
  assert.deepEqual(NOTE_LENGTH, { zh: 64, en: 180, de: 190 });
  assert.deepEqual(CAPTION_LENGTH, { zh: 14, en: 36, de: 40 });
  assert.deepEqual(DESC_LENGTH, { zh: 60, en: 160, de: 160 });
  const long = [note({ flaw: text('长'.repeat(65), 'x'.repeat(180), 'y'.repeat(191)) }), ...three().slice(1)];
  assert.deepEqual(validateNotes({ demo: long }, ['demo']), [], 'length is not an error');
  assert.deepEqual(overBudget({ demo: long }, {}), [
    { where: 'demo: note A1 flaw', lang: 'zh', length: 65, limit: 64 },
    { where: 'demo: note A1 flaw', lang: 'de', length: 191, limit: 190 },
  ]);
  assert.deepEqual(overBudget({}, { demo: [clip({ caption: text('室内', 'x'.repeat(37), 'y'.repeat(40)) })] }),
    [{ where: 'demo: video 1 caption', lang: 'en', length: 37, limit: 36 }]);
  assert.deepEqual(overBudget({ demo: three() }, { demo: [clip()] }), []);
});

/* ---------- reading the proof-read texts ---------- */

const NB = '\u00a0';
const HY = '\u2011';
const ZH = `# 定稿

栏目标题：不足与改进

## demo（演示项目）

A1
- 不足：第一条不足，300${NB}ms。
- 改进：第一条改进。

说明（不上页面）：这一行不属于任何一条。

A2
- 不足：第二条不足：带冒号。
- 改进：第二条改进。

## other-one（另一个）

B1
- 不足：另一个项目的不足。
- 改进：另一个项目的改进。
`;
const EN = `# English

## Labels

- Issue: this bullet is in a section that is not a project and must be ignored

### demo

**A1**
- Issue: First issue, 300${NB}ms, a link${HY}loss case.
- Fix: First fix.

**A2**
- Issue: Second issue: with a colon.
- Fix: Second fix.

### other-one

**B1**
- Issue: Issue of the other project.
- Fix: Fix of the other project.

## Change list

**A1**
- 原句：not part of the notes
- 改后：neither is this
`;
const IDS = ['demo', 'other-one'];

test('the notes are read from the Markdown: project heading, note name, two list items', () => {
  assert.deepEqual(parseNotes(ZH, IDS), {
    demo: [
      { id: 'A1', flaw: `第一条不足，300${NB}ms。`, fix: '第一条改进。' },
      { id: 'A2', flaw: '第二条不足：带冒号。', fix: '第二条改进。' },
    ],
    'other-one': [{ id: 'B1', flaw: '另一个项目的不足。', fix: '另一个项目的改进。' }],
  });
});

test('bold note names, deeper headings and sections that are not projects are handled', () => {
  const notes = parseNotes(EN, IDS);
  assert.deepEqual(Object.keys(notes), IDS);
  assert.equal(notes.demo.length, 2);
  assert.equal(notes.demo[0].flaw, `First issue, 300${NB}ms, a link${HY}loss case.`, 'special characters arrive untouched');
  assert.equal(notes.demo[1].flaw, 'Second issue: with a colon.');
  assert.equal(notes['other-one'][0].fix, 'Fix of the other project.');
});

test('Windows line ends and a byte-order mark do not matter', () => {
  assert.deepEqual(parseNotes('\ufeff' + ZH.replace(/\n/g, '\r\n'), IDS), parseNotes(ZH, IDS));
});

test('an incomplete or repeated note stops the import', () => {
  assert.throws(() => parseNotes('## demo\n\nA1\n- 不足：只有一句。\n\nA2\n- 不足：x\n- 改进：y\n', IDS), /A1.*1 of its two/);
  assert.throws(() => parseNotes('## demo\n\nA1\n- 不足：只有一句。\n', IDS), /A1.*1 of its two/);
  assert.throws(() => parseNotes('## demo\n\nA1\n- 不足：\n- 改进：y\n', IDS), /A1.*empty/);
  assert.throws(() => parseNotes('## demo\n\nA1\n- 不足：x\n- 改进：y\n\nA1\n- 不足：x\n- 改进：y\n', IDS), /A1.*twice/);
  assert.throws(() => parseNotes('## demo\n\nA1\n- 不足：x\n- 改进：y\n\n## demo\n', IDS), /demo.*twice/);
});

test('a pair written the wrong way round is noticed by its labels', () => {
  assert.throws(() => parseNotes('## demo\n\nA1\n- 不足：x\n- 改进：y\n\nA2\n- 改进：y\n- 不足：x\n', IDS), /labels/);
});

test('the three languages are put side by side; they must hold the same notes in the same order', () => {
  const zh = parseNotes(ZH, IDS);
  const en = parseNotes(EN, IDS);
  const merged = mergeNotes({ zh, en, de: en }, IDS);
  assert.deepEqual(merged.demo[0], {
    id: 'A1',
    flaw: { zh: `第一条不足，300${NB}ms。`, en: `First issue, 300${NB}ms, a link${HY}loss case.`, de: `First issue, 300${NB}ms, a link${HY}loss case.` },
    fix: { zh: '第一条改进。', en: 'First fix.', de: 'First fix.' },
  });
  assert.deepEqual(Object.keys(merged), IDS);
  const shorter = { ...en, demo: en.demo.slice(0, 1) };
  assert.throws(() => mergeNotes({ zh, en: shorter, de: en }, IDS), /demo.*en.*"A1".*"A1 A2"/);
  const swapped = { ...en, demo: [en.demo[1], en.demo[0]] };
  assert.throws(() => mergeNotes({ zh, en, de: swapped }, IDS), /demo.*de/);
  assert.throws(() => mergeNotes({ zh: { demo: zh.demo }, en, de: en }, IDS), /other-one/);
});

test('the written module can be loaded again and holds exactly what went in', async () => {
  const zh = parseNotes(ZH, IDS);
  const en = parseNotes(EN, IDS);
  const merged = mergeNotes({ zh, en, de: en }, IDS);
  const source = notesModule(merged);
  const loaded = await import(`data:text/javascript;charset=utf-8,${encodeURIComponent(source)}`);
  assert.deepEqual(loaded.NOTES, merged);
  assert.ok(!/[\u00a0\u2011]/.test(source.replace(/"(?:[^"\\]|\\.)*"/g, '""')), 'special characters only inside the texts');
});

/* ---------- reading a video file ---------- */

const u32 = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const box = (type, ...parts) => { const body = Buffer.concat(parts); return Buffer.concat([u32(body.length + 8), Buffer.from(type, 'latin1'), body]); };
const mvhd = (timescale, duration) => box('mvhd', u32(0), u32(0), u32(0), u32(timescale), u32(duration), Buffer.alloc(80));
const trak = handler => box('trak', box('tkhd', Buffer.alloc(84)), box('mdia', box('mdhd', Buffer.alloc(24)), box('hdlr', u32(0), u32(0), Buffer.from(handler, 'latin1'), Buffer.alloc(13))));
const ftyp = box('ftyp', Buffer.from('isom'), u32(512), Buffer.from('isomiso2avc1mp41'));

test('running time, track kinds and the place of the index are read from an MP4 file', () => {
  const silent = Buffer.concat([ftyp, box('moov', mvhd(1000, 29632), trak('vide')), box('mdat', Buffer.alloc(64))]);
  assert.deepEqual(mp4Info(silent), { seconds: 29.632, tracks: ['vide'], fastStart: true });
  const withSound = Buffer.concat([ftyp, box('mdat', Buffer.alloc(64)), box('moov', mvhd(600, 21009), trak('vide'), trak('soun'))]);
  assert.deepEqual(mp4Info(withSound), { seconds: 35.015, tracks: ['vide', 'soun'], fastStart: false });
});

test('a 64-bit movie header is read too; something that is not an MP4 is refused', () => {
  const u64 = n => { const b = Buffer.alloc(8); b.writeBigUInt64BE(BigInt(n)); return b; };
  const long = box('mvhd', u32(1 << 24), u64(0), u64(0), u32(1000), u64(90500), Buffer.alloc(80));
  assert.equal(mp4Info(Buffer.concat([ftyp, box('moov', long, trak('vide')), box('mdat', Buffer.alloc(8))])).seconds, 90.5);
  assert.throws(() => mp4Info(Buffer.from('RIFF....WEBPVP8 not a video at all')), /MP4/);
  assert.throws(() => mp4Info(Buffer.concat([ftyp, box('mdat', Buffer.alloc(8))])), /MP4/);
});

/* ---------- the real content ---------- */

const ids = PROJECTS.map(p => p.id);

test('the notes on the site are well-formed: every project has them, in three languages', () => {
  assert.deepEqual(validateNotes(NOTES, ids), []);
  assert.deepEqual(Object.keys(NOTES), ids, 'in the order of the drawer');
  const names = Object.values(NOTES).flat().map(n => n.id);
  assert.equal(new Set(names).size, names.length, 'no note twice');
});

test('no sentence of the notes carries its label, a line break or a leftover placeholder mark', () => {
  for (const [id, list] of Object.entries(NOTES)) {
    for (const n of list) {
      for (const part of ['flaw', 'fix']) {
        for (const lang of LANGS) {
          const s = n[part][lang];
          const where = `${id} ${n.id} ${part} ${lang}`;
          assert.ok(!/^(不足|改进|Issue|Fix|Flaw|Schwäche|Verbesserung)\s*[:：]/.test(s), `${where}: starts with a label`);
          assert.ok(!/[\n\r\t]/.test(s), `${where}: control character`);
          assert.equal(s, s.trim(), `${where}: space at an end`);
          assert.ok(!/[~⍽␣]|\*\*|`/.test(s), `${where}: a mark from the proof-reading file is left in the text`);
        }
      }
    }
  }
});

test('the videos on the site are well-formed', () => {
  assert.deepEqual(validateVideos(VIDEOS, ids), []);
  for (const clip of Object.values(VIDEOS).flat()) {
    for (const lang of LANGS) assert.ok(!/[.。]$/.test(clip.caption[lang]), `${clip.file} ${lang}: a caption has no full stop`);
  }
});

test('every listed video and cover exists, runs as long as the data says and has no sound track', () => {
  for (const [id, list] of Object.entries(VIDEOS)) {
    for (const c of list) {
      const files = videoFiles(c.file);
      for (const file of Object.values(files)) assert.ok(existsSync(new URL(`assets/video/${file}`, root)), `${id}: assets/video/${file}`);
      const info = mp4Info(readFileSync(new URL(`assets/video/${files.video}`, root)));
      assert.equal(c.seconds, Math.floor(info.seconds), `${c.file}: the file runs ${info.seconds.toFixed(2)} s`);
      assert.deepEqual(info.tracks, ['vide'], `${c.file}: picture only`);
      assert.equal(formatDuration(c.seconds).length, 4);
    }
  }
});

test('the interface has the words the notes and the videos need', () => {
  for (const key of ['notes.heading', 'notes.col.flaw', 'notes.col.fix', 'notes.flaw', 'notes.fix',
    'link.demo', 'video.silent', 'a11y.videos', 'a11y.play', 'a11y.video']) {
    assert.ok(STRINGS[key], key);
  }
  for (const lang of LANGS) {
    // The two column heads are the two words of the heading (§9.1).
    const heading = STRINGS['notes.heading'][lang];
    assert.ok(heading.startsWith(STRINGS['notes.col.flaw'][lang]), `${lang}: heading starts with the first column head`);
    assert.ok(heading.endsWith(STRINGS['notes.col.fix'][lang].toLowerCase()) || heading.endsWith(STRINGS['notes.col.fix'][lang]), `${lang}: heading ends with the second column head`);
    assert.match(translate(STRINGS, 'a11y.play', lang, { caption: 'X', n: 35 }), /X.*35/);
    assert.match(translate(STRINGS, 'a11y.video', lang, { caption: 'X' }), /X/);
  }
  // The hidden labels run straight into the sentence: a space after the colon in English and
  // German, a full-width colon and no space in Chinese.
  assert.match(STRINGS['notes.flaw'].zh, /：$/);
  assert.match(STRINGS['notes.fix'].zh, /：$/);
  for (const lang of ['en', 'de']) for (const key of ['notes.flaw', 'notes.fix']) assert.match(STRINGS[key][lang], /: $/, `${key} ${lang}`);
});
