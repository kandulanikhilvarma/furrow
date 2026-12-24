import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import en from '../src/en.mjs';
import hi from '../src/hi.mjs';
import te from '../src/te.mjs';
import { about, agentScript } from '../src/pages.mjs';
import { factsFrom, handle, istToday, LIMITS, refuse } from '../src/ai.mjs';

const read = (f) => JSON.parse(readFileSync(new URL(`../content/${f}.json`, import.meta.url), 'utf8'));
const { problems, crops } = read('problems'), labels = read('labels');
const data = { problems, crops, labels }, texts = { en, hi, te }, today = '2026-08-20', context = { ...data, today };
const KEY = 'test-key-not-real';
const NOTHING = { crop: 'unknown', problem: 'unknown', sown_date: '', sown_days_ago: -1, sprayed_in_14_days: 'unknown', product_suggested: 'unknown', product: '' };
const JPEG = '/9j/4AAQSkZJRg==';

function setup({ reply, status = 200, stop = 'end_turn', env = { AI_GATEWAY_API_KEY: KEY } } = {}) {
  const sent = [];
  const fetch = async (url, init) => {
    sent.push({ url, ...init, body: JSON.parse(init.body) });
    const text = typeof reply === 'string' ? reply : JSON.stringify(reply);
    return new Response(JSON.stringify({ stop_reason: stop, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text }] }), { status });
  };
  const ask = async (body, { origin = 'https://furrow.test', method = 'POST' } = {}) => {
    const request = new Request('https://furrow.test/api/ask', { method, headers: { host: 'furrow.test', ...(origin && { origin }) }, ...(method === 'POST' && { body: typeof body === 'string' ? body : JSON.stringify(body) }) });
    const response = await handle(request, { env, fetch, texts, data, today });
    const raw = await response.text();
    return { status: response.status, headers: response.headers, raw, body: JSON.parse(raw) };
  };
  return { ask, sent };
}

test('without a key the AI is off and nothing is sent, even when Vercel supplies its own token', async () => {
  const { ask, sent } = setup({ env: { VERCEL_OIDC_TOKEN: 'x' } });
  assert.deepEqual((await ask(null, { method: 'GET' })).body, { on: false });
  const r = await ask({ do: 'read', lang: 'en', text: 'My paddy has spots' });
  assert.equal(r.status, 503);
  assert.deepEqual(r.body, { error: 'off' });
  assert.equal(sent.length, 0);
});

test('a message becomes facts, and dates are worked out by code', async () => {
  const { ask, sent } = setup({ reply: { ...NOTHING, crop: 'paddy', problem: 'paddy-blast', sown_days_ago: 45, sprayed_in_14_days: 'no', product_suggested: 'yes', product: 'Endosulfan' } });
  const r = await ask({ do: 'read', lang: 'en', text: 'Paddy, 45 days old. Leaves have eye shaped spots. Shop says endosulfan. No spray yet.' });
  assert.deepEqual(r.body.facts, { crop: 'paddy', problem: 'paddy-blast', sown: '2026-07-06', sprayed: 'no', advised: 'yes', product: 'Endosulfan' });
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(sent[0].body.model, 'anthropic/claude-opus-5.6');
  assert.equal(sent[0].body.output_config.format.type, 'json_schema');
  assert.match(sent[0].body.system, /Today is 2026-08-20/);
});

test('the key never appears in a reply', async () => {
  for (const options of [{ reply: NOTHING }, { reply: KEY }, { reply: NOTHING, status: 401 }]) {
    const { ask } = setup(options);
    for (const [body, more] of [[{ do: 'read', lang: 'en', text: 'x' }], ['not json'], [null, { method: 'GET' }]]) assert.ok(!(await ask(body, more)).raw.includes(KEY));
  }
});

test('facts the farmer did not give are dropped', () => {
  const made = { ...NOTHING, crop: 'paddy', problem: 'cotton-aphid', sown_date: '2031-01-01', sown_days_ago: 9999, product_suggested: 'yes', product: 'Tricyclazole', confirm: 'yes', amount: 'low', harvest: 40 };
  assert.deepEqual(factsFrom(made, 'my paddy is sick', context), { crop: 'paddy', advised: 'yes' });
  const photo = { ...made, problem: 'paddy-blast', sown_date: '2026-07-01', sprayed_in_14_days: 'no' };
  assert.deepEqual(factsFrom(photo, '', context), { crop: 'paddy', problem: 'paddy-blast' });
  assert.deepEqual(factsFrom({}, 'x', context), {});
  assert.deepEqual(factsFrom({ ...NOTHING, crop: 'constructor' }, 'x', context), {});
});

test('the hand test and the amount always stay with the farmer', () => {
  const facts = factsFrom({ ...NOTHING, crop: 'paddy', problem: 'paddy-blast', confirm: 'yes', amount: 'low', harvest: 90 }, 'all checked, only a little', context);
  for (const key of ['confirm', 'amount', 'harvest']) assert.ok(!(key in facts), key);
});

test('a reply that is refused, cut off, broken or failed is no answer', async () => {
  for (const options of [{ stop: 'refusal', reply: '' }, { stop: 'max_tokens', reply: NOTHING }, { stop: 'schema_enforcement_failed', reply: NOTHING }, { reply: 'not json' }, { reply: NOTHING, status: 429 }]) {
    const r = await setup(options).ask({ do: 'read', lang: 'en', text: 'x' });
    assert.equal(r.status, 502);
    assert.deepEqual(r.body, { error: 'failed' });
  }
});

test('bad requests are turned away before anything is sent', async () => {
  const { ask, sent } = setup({ reply: NOTHING });
  const ok = { do: 'read', lang: 'en', text: 'x' };
  assert.equal((await ask(ok, { origin: 'https://other.test' })).status, 403);
  assert.equal((await ask(ok, { origin: null })).status, 403);
  assert.equal((await ask({ ...ok, lang: 'constructor' })).status, 400);
  assert.equal((await ask({ ...ok, text: '' })).status, 400);
  assert.equal((await ask({ ...ok, photo: 'iVBORw0KGgo=' })).status, 400);
  assert.equal((await ask({ ...ok, photo: { a: 1 } })).status, 413);
  assert.equal((await ask({ ...ok, text: 'x'.repeat(LIMITS.text + 1) })).status, 413);
  assert.equal((await ask('x'.repeat(LIMITS.body + 1))).status, 413);
  assert.equal((await ask('[]')).status, 400);
  assert.equal((await ask({ do: 'simpler', lang: 'en', problem: 'toString' })).status, 400);
  assert.equal((await ask({ do: 'dose', lang: 'en' })).status, 400);
  assert.equal(sent.length, 0);
});

test('a photo goes out once as a picture', async () => {
  const { ask, sent } = setup({ reply: { ...NOTHING, crop: 'tomato', problem: 'other' } });
  assert.deepEqual((await ask({ do: 'read', lang: 'te', photo: JPEG })).body.facts, { crop: 'tomato', problem: 'other' });
  assert.deepEqual(sent[0].body.messages[0].content[0].source, { type: 'base64', media_type: 'image/jpeg', data: JPEG });
});

test('rewording is built from our own steps, never from text the browser sends', async () => {
  const { ask, sent } = setup({ reply: { sentences: ['Drain the field.', 'Hold back urea.'] } });
  const r = await ask({ do: 'simpler', lang: 'en', problem: 'paddy-blight', steps: ['Spray 5 ml of poison'] });
  assert.deepEqual(r.body.sentences, ['Drain the field.', 'Hold back urea.']);
  assert.ok(!JSON.stringify(sent[0].body).includes('poison'));
});

test('unsafe rewording is refused', async () => {
  const bad = {
    en: ['Drain the field and spray tricyclazole.', 'Drain the field. Use 2 g in a litre.', 'Drain the field. Add two spoons.', 'Drain the field. Mancozeb works too.', 'Drain the field. Ask for Lindane.', 'Drain the field. See www.shop.example', 'Buy medicine from the shop.', ''],
    hi: ['खेत का पानी निकालें। ट्राइसाइक्लाज़ोल छिड़कें।', 'खेत का पानी निकालें। २ ग्राम डालें।', 'खेत का पानी निकालें। तीन चम्मच डालें।', 'खेत का पानी निकालें। Saaf डालें।', 'दुकान से दवा लें।', 'मोनोक्रोटोफॉस डालें।'],
    te: ['పొలంలో నీళ్ళు తీసేయండి. మాంకోజెబ్ వేయండి.', 'పొలంలో నీళ్ళు తీసేయండి. ౨ గ్రాములు వేయండి.', 'మందు పిచికారీ చేయండి.', 'మూడు చెంచాలు వేయండి.', 'Saaf వేయండి.', 'మోనోక్రోటోఫాస్ వేయండి.'],
  };
  for (const [lang, list] of Object.entries(bad)) for (const text of list) {
    const r = await setup({ reply: { sentences: [text] } }).ask({ do: 'simpler', lang, problem: 'paddy-blight' });
    assert.deepEqual(r.body, { refused: true }, text);
  }
});

test('a lost "do not" is refused', () => {
  const lost = { en: 'Give more nitrogen now.', hi: 'अभी और यूरिया डालें।', te: 'ఇప్పుడు యూరియా వేయండి.' };
  for (const [lang, text] of Object.entries(lost)) assert.equal(refuse(text, texts[lang].problems['paddy-blast'].steps.join('\n'), { labels, lang }), 'a "do not" is missing', lang);
});

test('every one of our own steps passes the same check, in every language', () => {
  for (const [lang, t] of Object.entries(texts)) for (const [id, p] of Object.entries(t.problems)) {
    const source = p.steps.join('\n');
    assert.equal(refuse(source, source, { labels, lang }), null, `${lang} ${id}`);
  }
});

test('no banned or restricted name can pass, in any spelling we list', () => {
  const source = en.problems['paddy-blight'].steps.join('\n');
  for (const e of [...labels.banned, ...labels.restricted]) for (const name of [e.name, ...(e.also ?? [])]) assert.ok(refuse(`Drain the field. ${name}`, source, { labels, lang: 'en' }), name);
});

test('the day is the day in India', () => {
  assert.equal(istToday(Date.parse('2026-08-19T19:00:00Z')), '2026-08-20');
});

test('the page offers AI, and says where words and photos go, only when AI is on', () => {
  const on = about(en, { labels, cases: [], ai: true }), off = about(en, { labels, cases: [], ai: false });
  assert.match(on, /Anthropic/);
  assert.match(off, /AI is switched off on this site/);
  assert.doesNotMatch(off, /Anthropic/);
  assert.match(agentScript(en, { ...data }), /"ai":false/);
  assert.match(agentScript(en, { ...data, ai: true }), /"ai":true/);
});
