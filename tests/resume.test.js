import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  SECTION_IDS, richText, validateResume, resumeStrings, privateDetails, projectEntries, projectHash,
} from '../assets/js/lib/resume.js';
import { parseInline, referenceLines, resumeLines, compareResume } from '../tools/check-resume.mjs';
import { RESUME } from '../assets/js/content/resume.js';
import { PROJECTS } from '../assets/js/content/projects.js';
import { parseHash } from '../assets/js/lib/route.js';
import { LANGS } from '../assets/js/lib/i18n.js';

const IDS = ['alpha', 'beta'];
const root = new URL('../', import.meta.url);
const clone = value => structuredClone(value);

/** A small résumé with every kind of entry the real one has. */
const sample = () => ({
  name: 'DOE Jane',
  contact: [
    { label: 'E-mail', text: 'jane@example.org', href: 'mailto:jane@example.org' },
    { label: 'LinkedIn', text: 'Jane DOE', href: 'https://www.linkedin.com/in/jane-doe-123456789' },
  ],
  pdf: 'assets/cv/Jane-Doe-CV.pdf',
  sections: [
    { id: 'education', title: 'Education', entries: [
      { title: 'Some University, Country', subtitle: 'M.Sc. Something', date: 'Sep. 2022 – Jul. 2026', points: [['GPA: 90 / 100'], ['A second point']] },
    ] },
    { id: 'publication', title: 'Publication', entries: [
      { text: [{ text: 'J. Doe', bold: true }, ', A. Other, “A title,” ', { text: 'A Conference (AC 2025)', italic: true }, ', 2025. DOI: ', { text: '10.1000/1.234', bold: true }], project: 'alpha', link: 'https://doi.org/10.1000/1.234' },
    ] },
    { id: 'research', title: 'Research Experience & Current Projects', entries: [
      { marker: 'i.', title: 'A Project – With a Dash', subtitle: 'Some Institute', date: 'Jan. 2025 – Present', points: [['Did a thing with a co-authored paper: ', { text: 'Its Title', italic: true }, '. ', { text: 'Jane D.', bold: true }, ', Other O.*']], project: 'alpha' },
    ] },
    { id: 'experience', title: 'Internships & Experiences', entries: [
      { marker: 'i.', title: 'A Company Co., Ltd.', date: 'Mar. 2026 – Apr. 2026', points: [['Worked']] },
    ] },
    { id: 'honors', title: 'Honors & Awards', entries: [
      { title: 'A Contest', subtitle: 'Second Prize', points: [['Built something']], project: 'beta' },
    ] },
    { id: 'skills', title: 'Technical Skills', entries: [
      { title: 'Software', text: ['One, Two, Three'] },
    ] },
  ],
});

/** The same résumé as the text export would have it, quirks included. */
const EXPORT = `# CV text, web version

Marks: **bold**, *italic*, [text](link). "‖" stands for the gap. Lines starting with "- " are bullets.

**DOE Jane**
E-mail: [jane@example.org](mailto:jane@example.org) | LinkedIn: [Jane DOE](https://www.linkedin.com/in/jane-doe-123456789)
**EDUCATION
**Some University, Country**  ‖  Sep. 2022 - Jul. 2026
*M.Sc. Something*
- GPA: 90 / 100
- A second point
**PUBLICATION
- **J. Doe**, A. Other, “A title,” *A Conference (AC 2025)*, 2025. DOI: **10.1000/1.234**
**RESEARCH EXPERIENCE & CURRENT PROJECTS
**i. A Project – With a Dash**  ‖  Jan. 2025 –  Present
*Some Institute*
- Did a thing with a co-authored paper: *Its Title*. **Jane D.**, Other O.*
**INTERNSHIPS & EXPERIENCES
**i. A Company Co., Ltd**.  ‖  Mar. 2026 -  Apr. 2026
- Worked
**HONORS & AWARDS
**A Contest** – *Second Prize*
- Built something
**TECHNICAL SKILLS
- **Software**: One, Two, Three
`.replace(/\n/g, '\r\n');

/* ---------- the shape ---------- */

test('a well-formed résumé passes', () => {
  assert.deepEqual(validateResume(sample(), IDS), []);
  assert.deepEqual(SECTION_IDS, ['education', 'publication', 'research', 'experience', 'honors', 'skills']);
});

test('name, contact and the PDF are required and well-formed', () => {
  const broken = (change, pattern) => { const r = sample(); change(r); assert.match(validateResume(r, IDS).join('\n'), pattern); };
  broken(r => { r.name = ''; }, /name/);
  broken(r => { r.name = 'DOE  Jane'; }, /name.*double space/);
  broken(r => { r.contact = []; }, /contact/);
  broken(r => { r.contact[0].href = 'javascript:alert(1)'; }, /contact E-mail.*https or mailto/);
  broken(r => { r.contact[1].href = 'http://insecure.example/'; }, /contact LinkedIn.*https or mailto/);
  broken(r => { r.contact[1].text = ''; }, /contact LinkedIn text/);
  broken(r => { r.pdf = 'https://elsewhere.example/cv.pdf'; }, /pdf/);
  broken(r => { r.pdf = 'assets/../secret.pdf'; }, /pdf/);
  broken(r => { r.pdf = 'assets/cv/cv.docx'; }, /pdf/);
});

test('the six sections are all there, once, with titles in ordinary case', () => {
  const r = sample();
  r.sections.pop();
  assert.match(validateResume(r, IDS).join('\n'), /section "skills" is missing/);
  const twice = sample();
  twice.sections.push(clone(twice.sections[0]));
  assert.match(validateResume(twice, IDS).join('\n'), /education: appears twice/);
  const shouting = sample();
  shouting.sections[0].title = 'EDUCATION';
  assert.match(validateResume(shouting, IDS).join('\n'), /education.*ordinary case/);
  const stranger = sample();
  stranger.sections[0].id = 'hobbies';
  assert.match(validateResume(stranger, IDS).join('\n'), /hobbies: id must be one of/);
});

test('an entry needs a title or a text, and only knows its own fields', () => {
  const broken = (change, pattern) => { const r = sample(); change(r.sections); assert.match(validateResume(r, IDS).join('\n'), pattern); };
  broken(s => { s[0].entries[0] = { points: [['orphan']] }; }, /needs a title or a text/);
  broken(s => { s[0].entries[0].html = '<b>x</b>'; }, /unknown field "html"/);
  broken(s => { s[0].entries = []; }, /education: has no entries/);
  broken(s => { s[0].entries[0].points = []; }, /points must be a list of bullets/);
  broken(s => { s[0].entries[0].subtitle = ' padded '; }, /subtitle: has a space at an end/);
});

test('a date range uses an en dash with one space either side', () => {
  const dated = value => { const r = sample(); r.sections[0].entries[0].date = value; return validateResume(r, IDS).join('\n'); };
  for (const good of ['Sep. 2022 – Jul. 2026', 'Sep. 2026 – Present', 'Jul. 2026 – Jul. 2028 (expected)']) assert.equal(dated(good), '', good);
  for (const bad of ['Sep. 2022 - Jul. 2026', 'Sep. 2022 –  Jul. 2026', 'Sep. 2022–Jul. 2026', 'Sep. 2022 — Jul. 2026', '2022 – 2026', 'September 2022 – July 2026', '']) {
    assert.match(dated(bad), /date must read like/, bad);
  }
});

test('emphasis is kept as pieces of text, never as markup', () => {
  const pointed = point => { const r = sample(); r.sections[0].entries[0].points[0] = point; return validateResume(r, IDS).join('\n'); };
  assert.equal(pointed(['plain']), '');
  assert.equal(pointed(['before ', { text: 'bold', bold: true }, ' and ', { text: 'italic', italic: true }]), '');
  assert.match(pointed('a bare string'), /list of text pieces/);
  assert.match(pointed([]), /list of text pieces/);
  assert.match(pointed(['with <b>markup</b>']), /HTML tag/);
  assert.match(pointed([{ text: 'x', bold: true, href: 'https://example.org' }]), /unknown field "href"/);
  assert.match(pointed([{ text: 'x', bold: 'yes' }]), /bold is either true or left out/);
  assert.match(pointed([{ text: 'no style' }]), /should be a plain string/);
  assert.match(pointed([{ html: '<i>x</i>' }]), /must be a string or/);
  assert.match(pointed(['two  spaces']), /double space/);
  assert.equal(richText(['a ', { text: 'b', bold: true }, ' c']), 'a b c');
});

test('a project link must name a project of the site; an outside link must be https', () => {
  const r = sample();
  r.sections[4].entries[0].project = 'wind-farm';
  assert.match(validateResume(r, IDS).join('\n'), /honors: A Contest: project "wind-farm" is not a project/);
  const outside = sample();
  outside.sections[1].entries[0].link = 'javascript:alert(1)';
  assert.match(validateResume(outside, IDS).join('\n'), /link must be an https address/);
});

test('an entry about a project leads to that project, in the language of the page, by the site\'s own route', () => {
  const r = sample();
  assert.deepEqual(projectEntries(r).map(({ section, entry }) => [section, entry.project]), [['publication', 'alpha'], ['research', 'alpha'], ['honors', 'beta']]);
  const honor = r.sections[4].entries[0];
  assert.equal(projectHash(honor, 'de'), '#/de/engineer/beta');
  assert.deepEqual(parseHash(projectHash(honor, 'zh'), IDS), { lang: 'zh', view: 'engineer', project: 'beta', page: null });
  assert.equal(projectHash(r.sections[0].entries[0], 'en'), null, 'an entry without a project leads nowhere');
});

/* ---------- no telephone number, no street address ---------- */

test('the web version carries no telephone number and no address; the full version is recognised', () => {
  assert.deepEqual(privateDetails(sample()), []);
  const found = change => { const r = sample(); change(r); return privateDetails(r).join('\n'); };
  assert.match(found(r => { r.contact.push({ label: 'Tel', text: '+65 0000 0000', href: 'tel:+6500000000' }); }), /telephone label[\s\S]*country code[\s\S]*telephone link/);
  assert.match(found(r => { r.contact[0].text = 'jane@example.org | Tel: 0000 0000'; }), /telephone label/);
  assert.match(found(r => { r.sections[0].entries[0].points.push(['Address: 1 Some Avenue, 000000, City']); }), /address label/);
  assert.match(found(r => { r.sections[0].entries[0].points.push(['call 0000 0000 any time']); }), /telephone number/);
  assert.match(found(r => { r.sections[0].entries[0].points.push(['1 Some Avenue, 123456, City']); }), /postal code/);
  assert.match(found(r => { r.name = 'DOE Jane, Telephone 12'; }), /telephone label/);
});

test('ordinary résumé text is not mistaken for private details', () => {
  const r = sample();
  r.sections[0].entries[0].points.push(
    ['Used CFD to address airflow problems in 2025'],
    ['GPA: 86.39 / 100 (Ranked top 5%)'],
    ['DOI: 10.1117/12.3114524, pages 1024 – 1031'],
    ['Studied B737 and A320 manuals, IELTS: 6.5, XFLR5'],
    ['Intelligent mobile robots and a telephoto lens'],
  );
  assert.deepEqual(privateDetails(r), []);
  assert.ok(r.contact[1].href.includes('123456789'), 'a long number inside an address is not a telephone number');
});

test('every string of the résumé can be read back, addresses marked as not visible', () => {
  const strings = resumeStrings(sample());
  const visible = strings.filter(s => s.visible).map(s => s.text);
  assert.ok(visible.includes('DOE Jane') && visible.includes('Second Prize') && visible.includes('One, Two, Three'));
  assert.ok(visible.includes('Did a thing with a co-authored paper: Its Title. Jane D., Other O.*'), 'pieces are joined');
  assert.deepEqual(strings.filter(s => !s.visible).map(s => s.text),
    ['assets/cv/Jane-Doe-CV.pdf', 'mailto:jane@example.org', 'https://www.linkedin.com/in/jane-doe-123456789', 'https://doi.org/10.1000/1.234']);
});

/* ---------- comparing with the text export ---------- */

test('the marks of the export are read: bold, italic, links, and a lone asterisk that is just an asterisk', () => {
  assert.deepEqual(parseInline('**J. Doe**, A. Other, *A Conference*, 2025.'),
    [{ text: 'J. Doe', bold: true }, { text: ', A. Other, ' }, { text: 'A Conference', italic: true }, { text: ', 2025.' }]);
  assert.deepEqual(parseInline('paper: *Its Title*. **Jane D.**, Other O.*'),
    [{ text: 'paper: ' }, { text: 'Its Title', italic: true }, { text: '. ' }, { text: 'Jane D.', bold: true }, { text: ', Other O.*' }]);
  assert.deepEqual(parseInline('E-mail: [a@b.c](mailto:a@b.c) | x'), [{ text: 'E-mail: ' }, { text: 'a@b.c', href: 'mailto:a@b.c' }, { text: ' | x' }]);
  assert.deepEqual(parseInline('**unclosed'), [{ text: '**unclosed' }]);
});

test('the export is read as headings, lines and bullets; the note at its top is skipped', () => {
  const lines = referenceLines(EXPORT);
  assert.equal(lines.length, 21);
  assert.deepEqual(lines[0], { kind: 'line', text: 'DOE Jane', marked: '**DOE Jane**', links: [] });
  assert.deepEqual(lines[1].links, ['mailto:jane@example.org', 'https://www.linkedin.com/in/jane-doe-123456789']);
  assert.deepEqual(lines[2], { kind: 'heading', text: 'EDUCATION', marked: null, links: [] });
  assert.equal(lines[3].text, 'Some University, Country ‖ Sep. 2022 – Jul. 2026', 'spaces and the dash of the date are tidied');
  assert.deepEqual(lines.filter(l => l.kind === 'heading').map(l => l.text),
    ['EDUCATION', 'PUBLICATION', 'RESEARCH EXPERIENCE & CURRENT PROJECTS', 'INTERNSHIPS & EXPERIENCES', 'HONORS & AWARDS', 'TECHNICAL SKILLS']);
  assert.equal(lines.at(-1).text, 'Software: One, Two, Three');
});

test('the module is laid out as the lines the export should have', () => {
  const lines = resumeLines(sample());
  assert.deepEqual(lines.map(l => `${l.kind === 'bullet' ? '- ' : ''}${l.text}`), referenceLines(EXPORT).map(l => `${l.kind === 'bullet' ? '- ' : ''}${l.text}`));
});

test('a module that says what the export says has no differences, quirks of the export aside', () => {
  // Quirks covered by the sample: headings with their bold left open, "Ltd**." with the full
  // stop outside the bold, a hyphen and uneven spaces in the dates, a literal asterisk.
  assert.deepEqual(compareResume(sample(), EXPORT), []);
});

test('a changed word is reported with both versions', () => {
  const r = sample();
  r.sections[4].entries[0].points[0] = ['Built some thing'];
  const differences = compareResume(r, EXPORT);
  assert.equal(differences.length, 1);
  assert.match(differences[0], /^changed \(honors: A Contest, point 1\)/);
  assert.match(differences[0], /résumé: - Built something/);
  assert.match(differences[0], /site: {3}- Built some thing/);
});

test('a missing sentence and an added one are reported', () => {
  const fewer = sample();
  fewer.sections[0].entries[0].points.pop();
  assert.deepEqual(compareResume(fewer, EXPORT), ['missing on the site: - A second point']);
  const more = sample();
  more.sections[3].entries[0].points.push(['Invented afterwards']);
  assert.deepEqual(compareResume(more, EXPORT), ['not in the résumé (experience: A Company Co., Ltd., point 2): - Invented afterwards']);
  const noSection = sample();
  noSection.sections.splice(5, 1);
  assert.deepEqual(compareResume(noSection, EXPORT), ['missing on the site: TECHNICAL SKILLS', 'missing on the site: - Software: One, Two, Three']);
});

test('titles, subtitles, dates, markers, the name and the contact line are compared too', () => {
  const changed = change => { const r = sample(); change(r); return compareResume(r, EXPORT).join('\n'); };
  assert.match(changed(r => { r.name = 'Jane Doe'; }), /changed \(name\)/);
  assert.match(changed(r => { r.contact[0].text = 'j@example.org'; }), /changed \(contact\)/);
  assert.match(changed(r => { r.sections[0].entries[0].title = 'Some University'; }), /changed \(education: Some University\)/);
  assert.match(changed(r => { r.sections[0].entries[0].subtitle = 'B.Sc. Something'; }), /changed \(education: Some University, Country, subtitle\)/);
  assert.match(changed(r => { r.sections[0].entries[0].date = 'Sep. 2022 – Jul. 2027'; }), /changed \(education/);
  assert.match(changed(r => { r.sections[2].entries[0].marker = 'ii.'; }), /changed \(research/);
  assert.match(changed(r => { r.sections[4].entries[0].subtitle = 'First Prize'; }), /changed \(honors: A Contest\)/);
  assert.match(changed(r => { r.sections[5].entries[0].title = 'Tools'; }), /changed \(skills: Tools\)/);
  assert.match(changed(r => { r.sections[1].title = 'Publications'; }), /changed \(publication: title\)/);
  assert.match(changed(r => { r.sections[3].entries[0].title = 'A Company Co., Ltd'; }), /changed \(experience/, 'even a full stop');
});

test('a bullet turned into a plain line, or two bullets swapped, is noticed', () => {
  const r = sample();
  r.sections[0].entries[0].points.reverse();
  assert.ok(compareResume(r, EXPORT).length > 0);
});

test('bold or italic in another place, and another link, are reported', () => {
  const r = sample();
  r.sections[1].entries[0].text[0] = 'J. Doe';
  const emphasis = compareResume(r, EXPORT);
  assert.equal(emphasis.length, 1);
  assert.match(emphasis[0], /^bold or italic differs \(publication: entry 1, text\)/);
  const italic = sample();
  italic.sections[2].entries[0].points[0][1] = { text: 'Its Title', bold: true };
  assert.match(compareResume(italic, EXPORT).join('\n'), /bold or italic differs \(research: A Project – With a Dash, point 1\)/);
  const link = sample();
  link.contact[1].href = 'https://www.linkedin.com/in/somebody-else';
  assert.match(compareResume(link, EXPORT).join('\n'), /links differ \(contact\)[\s\S]*jane-doe-123456789[\s\S]*somebody-else/);
});

test('only the allowed tidying is forgiven: spaces, and the dash of a date range', () => {
  const spaced = EXPORT.replace('- Built something', '-   Built   something  ').replace('Sep. 2022 - Jul. 2026', 'Sep. 2022  –  Jul. 2026');
  assert.deepEqual(compareResume(sample(), spaced), []);
  assert.ok(compareResume(sample(), EXPORT.replace('co-authored', 'co–authored')).length > 0, 'a dash inside a word is wording');
  assert.ok(compareResume(sample(), EXPORT.replace('“A title,”', '"A title,"')).length > 0, 'quotation marks are wording');
  assert.ok(compareResume(sample(), EXPORT.replace('Built something', 'built something')).length > 0, 'capitals are wording');
});

/* ---------- the real résumé ---------- */

const ids = PROJECTS.map(p => p.id);

test('the résumé on the site is well-formed', () => {
  assert.deepEqual(validateResume(RESUME, ids), []);
  assert.deepEqual(RESUME.sections.map(s => s.id), SECTION_IDS);
  assert.deepEqual(RESUME.sections.map(s => s.title),
    ['Education', 'Publication', 'Research Experience & Current Projects', 'Internships & Experiences', 'Honors & Awards', 'Technical Skills']);
});

test('the résumé on the site holds no telephone number and no address', () => {
  assert.deepEqual(privateDetails(RESUME), []);
  for (const { where, text } of resumeStrings(RESUME)) {
    assert.ok(!/\bTel\b|\+65|\bAddress\b/.test(text), `${where}: ${text}`);
  }
});

test('the contact line leads to the mailbox and the LinkedIn page, nowhere else', () => {
  assert.deepEqual(RESUME.contact.map(c => c.label), ['E-mail', 'LinkedIn']);
  assert.equal(RESUME.contact[0].href, `mailto:${RESUME.contact[0].text}`);
  assert.match(RESUME.contact[1].href, /^https:\/\/www\.linkedin\.com\/in\/[\w-]+$/, 'the clean address, without tracking parameters');
});

test('the PDF to download is in the repository', () => {
  assert.ok(existsSync(new URL(RESUME.pdf, root)), RESUME.pdf);
  assert.equal(readFileSync(new URL(RESUME.pdf, root)).subarray(0, 5).toString('latin1'), '%PDF-');
});

test('six entries lead to projects of the site, as agreed; the paper also leads to its DOI', () => {
  const linked = projectEntries(RESUME).map(({ section, entry }) => [section, entry.title ?? richText(entry.text).slice(0, 6), entry.project]);
  assert.deepEqual(linked, [
    ['publication', 'Q. Liu', 'pcaai-2025'],
    ['research', 'CFD Modeling of Microclimate in Glass Greenhouses', 'pcaai-2025'],
    ['honors', 'National Smart Car Competition', 'unicycle'],
    ['honors', 'MCM (Mathematical Contest in Modeling, USA)', 'mcm-2025'],
    ['honors', 'APMCM (Asia-Pacific Mathematical Contest in Modeling)', 'pcaai-2025'],
    ['honors', 'China National Undergraduate Mathematical Modeling Contest', 'cumcm-2024'],
  ]);
  for (const { entry } of projectEntries(RESUME)) {
    for (const lang of LANGS) {
      assert.deepEqual(parseHash(projectHash(entry, lang), ids), { lang, view: 'engineer', project: entry.project, page: null });
    }
  }
  const outside = RESUME.sections.flatMap(s => s.entries).filter(e => 'link' in e);
  assert.deepEqual(outside.map(e => e.link), ['https://doi.org/10.1117/12.3114524']);
  assert.ok(richText(outside[0].text).includes('10.1117/12.3114524'), 'the DOI that is printed is the one that is linked');
});

test('the résumé keeps its emphasis: the author in bold, the conference in italic', () => {
  const citation = RESUME.sections[1].entries[0].text;
  assert.deepEqual(citation[0], { text: 'Q. Liu', bold: true });
  assert.ok(citation.some(piece => piece.italic && piece.text.includes('PCAAI 2025')));
});
