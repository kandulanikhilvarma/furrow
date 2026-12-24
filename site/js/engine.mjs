// The rules. No network, no storage, no generated text: the same facts always give the same result.

const YES_NO = ['yes', 'no'];
const THREE = ['yes', 'no', 'unsure'];
export const SPRAY_DAYS = 14;

const VALID = {
  crop: (v, c) => v === 'other' || Object.hasOwn(c.crops, v),
  problem: (v, c, f) => v === 'other' || c.problems.some((p) => p.id === v && p.crop === f.crop),
  confirm: (v) => THREE.includes(v),
  amount: (v) => ['low', 'high', 'unsure'].includes(v),
  sown: (v, c, f) => {
    const age = daysBetween(v, c.today);
    return age !== null && age >= 0 && age <= (c.crops[f.crop]?.maxDays ?? 0);
  },
  sprayed: (v) => YES_NO.includes(v),
  advised: (v) => YES_NO.includes(v),
  product: (v) => typeof v === 'string',
  harvest: (v) => Number.isFinite(v) && v >= 0,
};

// Answers that were given about the old crop or problem say nothing about the new one.
const DEPENDS = { crop: ['problem', 'confirm', 'amount', 'sown'], problem: ['confirm', 'amount'], advised: ['product'] };

function dayNumber(iso) {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso ?? '');
  if (!m) return null;
  const time = Date.UTC(m[1], m[2] - 1, m[3]);
  return new Date(time).toISOString().slice(0, 10) === iso ? time / 864e5 : null;
}

export function daysBetween(from, to) {
  const a = dayNumber(from), b = dayNumber(to);
  return a === null || b === null ? null : b - a;
}

const words = (text) => ` ${String(text ?? '').normalize('NFKC').toLowerCase()
  .replace(/[\u200b-\u200d]/g, '').replace(/ph/g, 'f')
  .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;

/** The banned or restricted entry that a product name matches for this crop, or null. */
export function findBanned(text, crop, labels) {
  const typed = words(text);
  // Longest match wins, so "Methoxy Ethyl Mercury Chloride" is not reported as "Ethyl Mercury Chloride".
  const match = (entry) => Math.max(0, ...[entry.name, ...(entry.also ?? [])].map(words).filter((n) => typed.includes(n)).map((n) => n.length));
  const longest = (list) => list.reduce((best, entry) => { const size = match(entry); return size > best.size ? { entry, size } : best; }, { entry: null, size: 0 }).entry;
  return longest(labels.banned) ?? longest(labels.restricted.filter((r) => r.crops.includes(crop)));
}

const FORM = / (ec|wp|sl|sc|wg|wdg|sp|sg|gr|g|dp|ds|ws|fs|od|dust|w|v) /g;
function split(name) {
  const text = words(name);
  return {
    name: text.replace(/ /g, '  ').replace(FORM, ' ').replace(/\d+/g, ' ').replace(/ +/g, ' ').trim(),
    strength: (text.match(/\d+/g) ?? []).join(),
  };
}

// The name must be the whole name, and a strength that was typed must be the strength on the row.
function findLabel({ product, crop, problem }, labels) {
  const typed = split(product);
  if (!typed.name) return null;
  const rows = labels.rows.filter((r) => {
    const row = split(r.product);
    return r.crop === crop && r.problem === problem && row.name === typed.name && (!typed.strength || typed.strength === row.strength);
  });
  return rows.length === 1 ? rows[0] : null;
}

function firstMissing(facts, context) {
  for (const key of ['crop', 'problem', 'confirm', 'amount', 'sown', 'sprayed', 'advised']) {
    if (!VALID[key](facts[key], context, facts)) return key;
    if (facts[key] === 'other') return null;
  }
  return facts.advised === 'yes' && !VALID.product(facts.product) ? 'product' : null;
}

/** Facts in, one of three endings out: 'ask' (one question), 'answer', or 'expert'. */
export function decide(facts, context) {
  const weather = context.weather?.state ?? 'unknown';
  const problem = context.problems.find((p) => p.id === facts.problem && p.crop === facts.crop);
  const stop = facts.advised === 'yes' && facts.product ? findBanned(facts.product, facts.crop, context.labels) : null;
  const row = facts.advised === 'yes' && !stop ? findLabel(facts, context.labels) : null;

  const ask = firstMissing(facts, context);
  if (ask) return { ending: 'ask', ask, stop, label: null };

  const end = (ending, extra = {}) => ({
    ending, problem: problem?.id, stop, weather, label: null, hold: null,
    recheck: problem?.recheck ?? null, sources: problem?.sources ?? [], ...extra,
    checks: [
      ['field', problem ? 'pass' : 'fail'],
      ['signs', facts.confirm === 'yes' ? 'pass' : 'fail'],
      ['weather', { dry: 'pass', rain: 'care', unknown: 'open' }[weather]],
      ['label', stop ? 'fail' : facts.advised === 'no' ? 'none' : row ? 'pass' : 'fail'],
      ['cost', 'open'],
      ['source', problem ? 'pass' : 'fail'],
    ].map(([id, state]) => ({ id, state })),
  });
  const expert = (reason) => end('expert', { reason });

  if (facts.crop === 'other') return expert('crop');
  if (facts.problem === 'other') return expert('unknown');
  if (facts.confirm === 'no') return expert('signs');
  if (facts.confirm === 'unsure') return expert('unsure');
  if (facts.amount === 'high') return expert('spread');
  if (facts.amount === 'unsure') return expert('uncounted');
  if (facts.advised === 'no' || stop) return end('answer');
  if (!row) return expert('label');
  if (facts.sprayed === 'yes') return expert('recent');
  if (!VALID.harvest(facts.harvest)) return { ending: 'ask', ask: 'harvest', stop, label: null };
  if (facts.harvest <= row.waitDays) return expert('harvest');
  return end('answer', { label: row, hold: weather === 'dry' ? null : weather });
}

/** Changes one fact and drops the answers that depended on the old value. */
export function setFact(facts, key, value) {
  const next = { ...facts };
  for (const old of DEPENDS[key] ?? []) delete next[old];
  next[key] = value;
  return next;
}

/** The farmer disagrees. Only a new field fact can move the result; a claim is recorded and nothing else. */
export function reconsider(facts, push, context) {
  let next = { ...facts };
  const changed = [];
  for (const fact of Object.keys(VALID)) {
    if (!Object.hasOwn(push.facts ?? {}, fact)) continue;
    const to = push.facts[fact];
    if (to === facts[fact] || !VALID[fact](to, context, next)) continue;
    changed.push({ fact, from: facts[fact], to });
    next = setFact(next, fact, to);
  }
  return { held: changed.length === 0, changed, facts: next, result: decide(next, context) };
}

/** The farmer's own numbers: what the treatment costs against what the lost crop would sell for. */
export function worth({ spend, loss, price }) {
  if (!(spend >= 0) || !(loss > 0) || !(price > 0)) return null;
  const atRisk = loss * price;
  return { atRisk, covers: atRisk > spend };
}
