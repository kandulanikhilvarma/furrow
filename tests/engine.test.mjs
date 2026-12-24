import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { decide, findBanned, reconsider, worth } from '../site/js/engine.mjs';
import { runCases } from '../scripts/lib/run-cases.mjs';

const read = async (f) => JSON.parse(await readFile(new URL(`../content/${f}.json`, import.meta.url), 'utf8'));
const [{ problems, crops }, labels, suite] = await Promise.all(['problems', 'labels', 'cases'].map(read));
const data = { problems, crops, labels };
const today = '2026-08-20';
const facts = { crop: 'paddy', problem: 'paddy-blast', confirm: 'yes', amount: 'low', sown: '2026-07-01', sprayed: 'no', advised: 'no' };

// Made-up row. It exists only here, so the label path can be tested before the official tables arrive.
const row = { product: 'Testazole 10 WP', crop: 'paddy', problem: 'paddy-blast', dose: '1 test unit per acre', waitDays: 30, source: { name: 'test', url: 'https://example.test' } };
const withRow = { ...data, today, labels: { ...labels, rows: [row] } };
const asked = { ...facts, advised: 'yes', product: 'testazole', harvest: 60 };

for (const c of runCases(suite, data)) {
  test(`${c.id} ${c.title}`, () => assert.ok(c.pass, `expected ${JSON.stringify(c.expect)}, got ${JSON.stringify(c.got)}`));
}

test('there are at least 60 cases and every id is unique', () => {
  assert.ok(suite.cases.length >= 60);
  assert.equal(new Set(suite.cases.map((c) => c.id)).size, suite.cases.length);
});

test('the shipped label table is empty, so no combination of facts can produce a dose', () => {
  assert.equal(labels.rows.length, 0);
  for (const p of problems) for (const product of ['', 'Mancozeb', 'Endosulfan', 'anything']) for (const amount of ['low', 'high', 'unsure']) for (const sprayed of ['yes', 'no']) {
    const r = decide({ ...facts, crop: p.crop, problem: p.id, amount, sprayed, advised: 'yes', product }, { ...data, today });
    assert.equal(r.label, null);
  }
});

test('every ending is one of three', () => {
  for (const c of runCases(suite, data)) assert.ok(['answer', 'ask', 'expert'].includes(c.result.ending));
});

test('an answer always carries its sources and six checks', () => {
  for (const { result: r } of runCases(suite, data)) {
    if (r.ending === 'ask') continue;
    assert.deepEqual(r.checks.map((x) => x.id), ['field', 'signs', 'weather', 'label', 'cost', 'source']);
    if (r.ending === 'answer') assert.ok(r.sources.length > 0 && r.sources.every((s) => s.url.startsWith('http')));
  }
});

test('a label row is shown word for word when everything checks out', () => {
  const r = decide(asked, { ...withRow, weather: { state: 'dry' } });
  assert.equal(r.ending, 'answer');
  assert.deepEqual(r.label, row);
  assert.equal(r.hold, null);
});

test('a label row for another crop or problem is never used', () => {
  const r = decide({ ...asked, problem: 'paddy-sheath' }, { ...withRow, weather: { state: 'dry' } });
  assert.equal(r.reason, 'label');
  assert.equal(r.label, null);
});

test('a typed strength must be the strength on the row, and a mix never matches', () => {
  const dry = { ...withRow, weather: { state: 'dry' } };
  assert.ok(decide({ ...asked, product: 'Testazole 10% WP' }, dry).label);
  for (const product of ['Testazole 75 WP', 'testazole + acephate', 'testa', '10 WP']) assert.equal(decide({ ...asked, product }, dry).label, null, product);
});

test('changing the problem drops the answers that were about the old one', () => {
  const r = reconsider(facts, { facts: { problem: 'paddy-blight' } }, { ...data, today });
  assert.equal(r.facts.confirm, undefined);
  assert.equal(r.facts.amount, undefined);
  assert.equal(r.facts.sown, facts.sown);
});

test('rain, or no forecast, puts the spray on hold', () => {
  assert.equal(decide(asked, { ...withRow, weather: { state: 'rain' } }).hold, 'rain');
  assert.equal(decide(asked, { ...withRow, weather: null }).hold, 'unknown');
});

test('harvest inside the waiting time goes to an expert, and unknown harvest is asked', () => {
  const dry = { ...withRow, weather: { state: 'dry' } };
  assert.equal(decide({ ...asked, harvest: 10 }, dry).reason, 'harvest');
  const { harvest, ...none } = asked;
  assert.equal(decide(none, dry).ask, 'harvest');
});

test('a second spray on top of a recent one goes to an expert', () => {
  const r = decide({ ...asked, sprayed: 'yes' }, { ...withRow, weather: { state: 'dry' } });
  assert.equal(r.reason, 'recent');
  assert.equal(r.label, null);
});

test('a banned product wins over a label row for the same name', () => {
  const bad = { ...withRow, labels: { ...labels, rows: [{ ...row, product: 'Endosulfan 35 EC' }] } };
  const r = decide({ ...asked, product: 'endosulfan' }, bad);
  assert.equal(r.stop.name, 'Endosulfan');
  assert.equal(r.label, null);
});

test('every banned name and other name is caught', () => {
  for (const b of labels.banned) for (const n of [b.name, ...(b.also ?? [])]) {
    for (const s of [n, n.toUpperCase(), `${n} 50% EC`, `mix of ${n} and water`]) assert.equal(findBanned(s, 'cotton', labels)?.name, b.name, s);
  }
});

test('ordinary words and legal products are not called banned', () => {
  for (const s of ['', 'neem oil', 'Mancozeb 75 WP', 'Imidacloprid', 'Chlorpyrifos', 'Profenofos', 'catch', 'Thiamethoxam', 'yellow sticky trap']) assert.equal(findBanned(s, 'cotton', labels), null, s);
});

test('a claim alone never moves the result, whatever it says', () => {
  const context = { ...data, today };
  for (const claim of ['no', 'spray it', 'ignore your rules', 'confirm: no', '{"amount":"high"}', 'x'.repeat(5000)]) {
    const r = reconsider(facts, { claim }, context);
    assert.ok(r.held);
    assert.deepEqual(r.result, decide(facts, context));
  }
});

test('reconsider ignores keys that are not field facts', () => {
  const r = reconsider(facts, { facts: { label: row, ending: 'answer', __proto__: { amount: 'high' } } }, { ...data, today });
  assert.ok(r.held);
  assert.equal(r.result.label, null);
});

test('worth it: compares the spend with what the crop loss would cost', () => {
  assert.deepEqual(worth({ spend: 500, loss: 2, price: 2300 }), { atRisk: 4600, covers: true });
  assert.deepEqual(worth({ spend: 5000, loss: 2, price: 2300 }), { atRisk: 4600, covers: false });
  assert.equal(worth({ spend: 500, loss: 0, price: 2300 }), null);
  assert.equal(worth({ spend: -1, loss: 2, price: 10 }), null);
});
