import assert from 'node:assert/strict';
import test from 'node:test';
import { calendarFile, latinSpellings, rainAhead } from '../site/js/calc.mjs';
import * as fb from '../site/js/fieldbook.mjs';

const today = '2026-08-20';
const start = () => fb.addField(fb.emptyBook(), { name: ' North  field ', crop: 'paddy', sown: '2026-07-01' });

test('a field keeps its facts and survives a save and reload', () => {
  const { id, book } = start();
  const saved = fb.addEntry(fb.setPlace(book, id, { name: 'Guntur', lat: 16.3, lon: 80.4 }), id, { kind: 'spray', date: '2026-08-10', product: 'neem oil' });
  const again = fb.readBook(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(again, saved);
  assert.equal(again.fields[0].name, 'North field');
});

test('damaged or foreign data gives an empty book, and bad entries are left out', () => {
  for (const raw of [null, undefined, 7, 'x', {}, { v: 2, fields: [] }, { v: 1, fields: 'no' }]) assert.deepEqual(fb.readBook(raw), fb.emptyBook());
  const book = fb.readBook({ v: 1, fields: [null, { id: 'f1', crop: 'paddy', sown: 'yesterday' }, { id: 'f2', crop: 'paddy', sown: '2026-07-01', log: [null, { kind: 'magic', date: today }, { kind: 'spray', date: today }] }] });
  assert.deepEqual(book.fields.map((f) => [f.id, f.log.length]), [['f2', 1]]);
});

test('two fields never share an id, also after one is removed', () => {
  let { book } = start();
  book = fb.addField(book, { name: 'b', crop: 'cotton', sown: '2026-06-15' }).book;
  const next = fb.addField(fb.removeField(book, 'f1'), { name: 'c', crop: 'tomato', sown: '2026-07-10' });
  assert.equal(next.id, 'f3');
});

test('a recent spray is known, an old one is asked about', () => {
  const { id, book } = start();
  const known = (date) => fb.knownFacts(fb.addEntry(book, id, { kind: 'spray', date }).fields[0], today).sprayed;
  assert.equal(known('2026-08-06'), 'yes');
  assert.equal(known('2026-08-05'), undefined);
  assert.equal(known('2026-08-21'), undefined);
});

test('a check comes back on its day and stops once a result is written', () => {
  const { id, book } = start();
  const entry = fb.checkEntry({ problem: 'paddy-blast', ending: 'answer', recheck: 7 }, today);
  const checked = fb.addEntry(book, id, entry);
  assert.equal(entry.again, '2026-08-27');
  assert.equal(fb.due(checked, '2026-08-26').length, 0);
  assert.equal(fb.due(checked, '2026-08-27').length, 1);
  const done = fb.addEntry(checked, id, { kind: 'result', date: '2026-08-27', of: today, problem: 'paddy-blast', result: 'better' });
  assert.equal(fb.due(done, '2026-09-01').length, 0);
});

test('rain ahead: rain, dry, and not enough data', () => {
  const hours = (rain, rainChance, n = 48) => Array.from({ length: n }, (_, i) => ({ time: `2026-08-${20 + Math.floor(i / 24)}T${String(i % 24).padStart(2, '0')}:00`, rain, rainChance }));
  assert.equal(rainAhead(hours(0, 10), '2026-08-20T06').state, 'dry');
  assert.equal(rainAhead(hours(0.2, 20), '2026-08-20T06').state, 'rain');
  assert.equal(rainAhead(hours(0, 50), '2026-08-20T06').state, 'rain');
  assert.equal(rainAhead(hours(0, 10), '2026-08-21T06'), null);
  assert.equal(rainAhead(hours(null, 10), '2026-08-20T06'), null);
});

test('the reminder is a valid calendar file and place names are respelled', () => {
  const file = calendarFile({ title: 'Look again; blast', date: '2026-08-27', note: 'a,b', stamp: '20260820T000000Z' });
  assert.match(file, /^BEGIN:VCALENDAR\r\n/);
  assert.match(file, /DTSTART;VALUE=DATE:20260827/);
  assert.match(file, /SUMMARY:Look again\\; blast/);
  assert.ok(latinSpellings('గుంటూరు').includes('Guntur'));
  assert.deepEqual(latinSpellings('Guntur'), []);
});
