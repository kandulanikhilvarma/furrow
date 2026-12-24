import { calendarFile, latinSpellings, pickPlace, rainAhead } from './calc.mjs';
import { daysBetween, decide, reconsider, setFact, worth } from './engine.mjs';
import * as fb from './fieldbook.mjs';
import { picture } from './pictures.mjs';
import { readBlock, simplerBlock } from './ask.mjs';

const T = JSON.parse(document.getElementById('t').textContent), A = T.agent;
const DATA = JSON.parse(document.getElementById('data').textContent);
const app = document.getElementById('app'), shelf = document.getElementById('fields');
const LOCALE = `${T.code}-IN-u-nu-latn`;
const ORDER = ['crop', 'problem', 'confirm', 'amount', 'sown', 'sprayed', 'advised'];

const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const money = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const day = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', timeZone: 'UTC' });
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const h = (tag, props = {}, ...children) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...children.flat().filter((c) => c != null && c !== false));
  return e;
};
const drawing = (id) => { const box = h('template'); box.innerHTML = picture(id); return box.content.firstChild; };
const plain = (text, onclick, cls = '') => h('button', { type: 'button', class: `plain ${cls}`, onclick }, text);
const button = (text, onclick) => h('button', { type: 'button', class: 'btn', onclick }, text);
const choices = (list) => h('div', { class: 'choices' }, list.map(([text, act]) => h('button', { type: 'button', onclick: act }, text)));
const pictures = (list, act) => h('div', { class: 'pictures' }, list.map(([id, name, sign]) => h('button', { type: 'button', onclick: () => act(id) }, drawing(id), h('b', {}, name), sign && h('span', {}, sign))));
const form = (submit, ...children) => h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); submit(); } }, ...children);
const block = (title, ...children) => h('section', { class: 'block' }, h('h3', {}, title), ...children);

// Private browsing can refuse storage. The answer still works, it is just not kept.
let book;
try { book = fb.readBook(JSON.parse(localStorage.getItem(fb.KEY))); } catch { book = fb.emptyBook(); }
function keep(next) {
  book = next;
  drawBook();
  try { localStorage.setItem(fb.KEY, JSON.stringify(book)); return true; } catch { return false; }
}

let state, past;
const fresh = (over = {}) => ({ facts: {}, given: [], fieldId: null, place: null, weather: null, note: null, saved: null, ...over });
const context = () => ({ ...DATA, today: today(), weather: state.weather });
const go = (next) => { past.push(state); state = next; draw(); };
const answer = (key, value) => go({ ...state, facts: setFact(state.facts, key, value), note: state.note, saved: null });

function start(field) {
  past = [];
  state = field ? fresh({ facts: fb.knownFacts(field, today()), given: Object.keys(fb.knownFacts(field, today())), fieldId: field.id, place: field.place ?? null }) : fresh();
  draw();
}

function draw({ focus = true } = {}) {
  globalThis.speechSynthesis?.cancel();
  const r = decide(state.facts, context());
  app.replaceChildren(...(r.ending === 'ask' ? question(r) : result(r)));
  offerListen();
  if (!focus) return;
  const title = app.querySelector('h2');
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  if (app.getBoundingClientRect().top < 0) scrollTo({ top: 0 });
}

const listen = () => h('button', { type: 'button', class: 'plain listen', hidden: true }, A.listen);
const bar = (left) => h('div', { class: 'bar' }, past.length ? plain(A.back, () => { state = past.pop(); draw(); }) : null, left && h('span', {}, left), listen());
const notice = () => state.note && h('p', { class: 'moved', role: 'status', 'data-say': '' }, state.note);

const facts = (f) => [['crop', T.crops[f.crop]], ['problem', f.problem && (T.problems[f.problem]?.name ?? A.none)], ['sown', f.sown && day(f.sown)], ['sprayed', f.sprayed && A[f.sprayed]], ['product', { yes: f.product || A.noteUnknown, no: A.no }[f.advised]]].filter(([, v]) => v).map(([k, v]) => [k, A.noteLines[k], v]);
const kit = { T, h, plain, form, facts, current: () => state, use: (read) => go({ ...state, facts: read, note: null, saved: null }), drop: (f, key) => { const { [key]: _, ...rest } = f; if (key === 'product') delete rest.advised; return key === 'crop' ? {} : rest; } };

// --- questions ----------------------------------------------------------------
function question({ ask }) {
  const f = state.facts, texts = T.problems[f.problem];
  const open = ORDER.filter((k) => !state.given.includes(k));
  const step = open.includes(ask) ? fill(A.step, { n: open.indexOf(ask) + 1, total: open.length }) : '';
  const yesNo = (key) => choices([[A.yes, () => answer(key, 'yes')], [A.no, () => answer(key, 'no')]]);
  const body = {
    crop: () => pictures([...Object.keys(DATA.crops), 'other'].map((c) => [c, T.crops[c]]), (c) => answer('crop', c)),
    problem: () => problemPictures((p) => answer('problem', p)),
    confirm: () => confirmForm((v) => answer('confirm', v)),
    amount: () => amountForm((v) => answer('amount', v)),
    sown: () => {
      const max = today(), min = new Date(Date.parse(max) - DATA.crops[f.crop].maxDays * 864e5).toISOString().slice(0, 10);
      const input = h('input', { type: 'date', max, min, required: true, 'aria-label': A.ask.sown }), error = h('p', { class: 'err', role: 'alert' });
      const send = () => { const age = daysBetween(input.value, max); if (age === null || age < 0 || age > DATA.crops[f.crop].maxDays) error.textContent = A.badDate; else answer('sown', input.value); };
      const ask = form(send, h('label', {}, input), h('button', { class: 'btn' }, A.next));
      ask.noValidate = true;
      return [ask, error];
    },
    sprayed: () => yesNo('sprayed'),
    advised: () => yesNo('advised'),
    product: () => {
      const input = h('input', { type: 'text', maxlength: 80, autocomplete: 'off', required: true });
      return [form(() => input.value.trim() && answer('product', input.value.trim()), h('label', {}, A.productHint, input), h('button', { class: 'btn' }, A.next)), plain(A.noName, () => answer('product', ''))];
    },
    harvest: () => {
      const input = h('input', { type: 'number', min: 0, max: 400, inputmode: 'numeric', required: true });
      return form(() => answer('harvest', Number(input.value)), h('label', {}, A.days, input), h('button', { class: 'btn' }, A.next));
    },
  }[ask]();
  const say = { confirm: texts?.test, amount: texts?.amount }[ask];
  return [
    bar(step), notice(), h('h2', { 'data-say': '' }, A.ask[ask]), say && h('p', { class: 'ask-text', 'data-say': '' }, say),
    ask === 'confirm' && h('div', { class: 'one' }, drawing(f.problem)), body, DATA.ai && !f.crop && readBlock(kit), ['problem', 'confirm'].includes(ask) && h('p', { class: 'small block' }, A.drawing),
  ].flat().filter(Boolean);
}
const problemPictures = (act) => pictures([...DATA.problems.filter((p) => p.crop === state.facts.crop).map((p) => [p.id, T.problems[p.id].name, T.problems[p.id].sign]), ['other', A.none]], act);
const confirmForm = (act) => choices([[A.yes, () => act('yes')], [A.no, () => act('no')], [A.unsure, () => act('unsure')]]);
const amountForm = (act) => { const t = T.problems[state.facts.problem]; return choices([[t.low, () => act('low')], [t.high, () => act('high')], [A.unsure, () => act('unsure')]]); };

// --- the result ---------------------------------------------------------------
function result(r) {
  const t = T.problems[r.problem], expert = r.ending === 'expert', sure = state.facts.confirm === 'yes';
  const steps = t && sure && [h('ol', { class: 'steps' }, t.steps.map((s) => h('li', { 'data-say': '' }, s))), h('p', { class: 'avoid', 'data-say': '' }, h('b', {}, `${A.avoid}: `), t.avoid), DATA.ai && simplerBlock(kit, r.problem)].filter(Boolean);
  return [
    bar(), notice(), r.stop && halt(r.stop),
    h('h2', { 'data-say': '' }, expert ? A.expertTitle : fill(A.answerTitle, { problem: t.name })),
    expert && h('p', { class: 'ask-text', 'data-say': '' }, A.reasons[r.reason]),
    expert && h('p', { class: 'row' }, h('a', { class: 'btn', href: 'tel:18001801551' }, A.call)),
    expert && h('p', { class: 'small block', style: 'margin-top:12px' }, A.callNote),
    r.label && labelRow(r),
    steps && block(expert ? A.meanwhile : A.doNow, ...steps),
    (expert || r.stop) && noteBlock(r),
    saveBlock(r),
    checksBlock(r),
    r.sources.length > 0 && block(A.sources, h('ul', {}, r.sources.map((s) => h('li', {}, h('a', { href: s.url }, s.name))))),
    disagreeBlock(r),
    h('p', { class: 'review', 'data-say': '' }, A.review),
    button(A.again, () => start()),
  ].filter(Boolean);
}

const halt = (stop) => h('div', { class: 'halt', role: 'alert' }, h('strong', { 'data-say': '' }, fill(A.stopTitle, { name: stop.name })),
  h('p', { 'data-say': '' }, stop.crops ? A.stopCrop : A.stopText), h('a', { href: DATA.labels.source.url }, A.stopSource));

const labelRow = ({ label, hold }) => block(A.labelTitle, hold && h('p', { class: 'err' }, hold === 'rain' ? A.holdRain : A.holdUnknown),
  h('p', {}, `${label.product}: ${label.dose}`), h('p', {}, fill(A.labelWait, { n: label.waitDays })), h('a', { href: label.source.url }, label.source.name));

function noteText(r) {
  const f = state.facts, t = T.problems[f.problem], L = A.noteLines;
  const tell = { yes: A.yes, no: A.no, unsure: A.unsure };
  return [
    [L.crop, T.crops[f.crop]], [L.problem, t?.name ?? (f.problem && A.none)], [L.confirm, t && f.confirm && `${t.test} ${tell[f.confirm]}`],
    [L.amount, t && f.amount && `${t.amount} ${{ low: t.low, high: t.high, unsure: A.unsure }[f.amount]}`],
    [L.sown, f.sown && `${day(f.sown)} (${fill(A.dayOld, { n: daysBetween(f.sown, today()) })})`], [L.sprayed, tell[f.sprayed]],
    [L.product, f.advised === 'yes' && (f.product || A.noteUnknown)], [L.place, state.place?.name], [L.why, r.reason && A.reasons[r.reason]],
  ].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
}
function noteBlock(r) {
  const text = noteText(r), status = h('p', { class: 'small', role: 'status' });
  const copy = async () => { try { await navigator.clipboard.writeText(text); status.textContent = A.copied; } catch { status.textContent = A.copyFailed; } };
  return block(A.noteTitle, h('p', { class: 'note' }, text), h('div', { class: 'row' },
    navigator.share && plain(A.share, () => navigator.share({ text }).catch(() => {})), plain(A.copy, copy)), status);
}

function saveBlock(r) {
  const { crop, sown } = state.facts;
  if (!r.problem || !sown) return null;
  if (state.saved) return h('div', { class: 'block' }, h('p', { class: 'moved', role: 'status' }, state.saved.text), state.saved.again && plain(A.remind, () => remind(r, state.saved.again)));
  const input = !state.fieldId && h('input', { type: 'text', maxlength: 40, value: fill(A.defaultName, { crop: T.crops[crop] }), required: true });
  const save = () => {
    const entry = fb.checkEntry(r, today());
    let next = book, id = state.fieldId;
    if (!id) ({ id, book: next } = fb.addField(book, { name: input.value.trim() || input.defaultValue, crop, sown }));
    if (state.place) next = fb.setPlace(next, id, state.place);
    const kept = keep(fb.addEntry(next, id, entry));
    state = { ...state, fieldId: id, saved: { text: !kept ? A.stopNoSave : entry.again ? fill(A.saved, { date: day(entry.again) }) : A.savedPlain, again: kept && entry.again } };
    draw({ focus: false });
    app.querySelector('.block .moved')?.scrollIntoView({ block: 'nearest' });
  };
  const box = form(save, input && h('label', {}, A.fieldName, input), h('button', { class: 'btn' }, r.ending === 'expert' ? A.saveExpert : A.save));
  box.classList.add('block');
  return box;
}

function remind(r, date) {
  const title = fill(A.remindTitle, { problem: T.problems[r.problem].name });
  const file = calendarFile({ title, date, note: A.review, stamp: new Date().toISOString().replace(/[-:]|\.\d+/g, '') });
  download(file, 'text/calendar', 'furrow.ics');
}
function download(text, type, name) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function checksBlock(r) {
  return block(A.checksTitle, h('ul', { class: 'checked' }, r.checks.map(({ id, state: s }) => {
    const text = id === 'label' && r.stop ? A.stopState : fill(A.states[id][s], { n: r.sources.length });
    return h('li', {}, h('span', {}, T.checks[id][0]), h('div', { class: s }, text), id === 'weather' && rainForm(), id === 'cost' && worthForm());
  })));
}

let run = 0;
function rainForm() {
  if (state.weather) return h('output', { class: 'small' }, fill(A.placeDone, { place: state.place.name, ...state.weather }));
  const input = h('input', { type: 'text', maxlength: 60, value: state.place?.name.split(',')[0] ?? '', autocomplete: 'address-level2', required: true }), status = h('p', { class: 'small', role: 'status' }, A.placeNote);
  const get = async (url) => { const res = await fetch(url, { signal: AbortSignal.timeout(15000) }); if (!res.ok) throw new Error(res.status); return res.json(); };
  const search = async (name, language) => (await get(`https://geocoding-api.open-meteo.com/v1/search?${new URLSearchParams({ name, count: 10, language, countryCode: 'IN' })}`)).results ?? [];
  const check = async () => {
    const name = input.value.trim(), mine = ++run, asked = state;
    if (!name) return;
    status.textContent = A.placeWait;
    try {
      let place = asked.place?.name.split(',')[0] === name ? asked.place : null;
      if (!place) {
        // The service knows few Indian-script names, so also try the name in Latin letters.
        const spot = pickPlace(await search(name, T.code)) ?? pickPlace((await Promise.all(latinSpellings(name).map((s) => search(s, 'en')))).flat());
        if (mine !== run || state !== asked) return;
        if (!spot) { status.textContent = A.placeMissing; return; }
        place = { name: [spot.name, spot.admin1].filter(Boolean).join(', '), lat: spot.latitude, lon: spot.longitude };
      }
      const w = (await get(`https://api.open-meteo.com/v1/forecast?${new URLSearchParams({ latitude: place.lat, longitude: place.lon, hourly: 'precipitation_probability,precipitation', forecast_days: 3, timezone: 'Asia/Kolkata' })}`)).hourly;
      if (mine !== run || state !== asked) return;
      const weather = rainAhead(w.time.map((time, i) => ({ time, rain: w.precipitation[i], rainChance: w.precipitation_probability[i] })), new Date(Date.now() + 19800e3).toISOString().slice(0, 13));
      if (!weather) throw new Error('forecast is incomplete');
      state = { ...state, place, weather };
      if (state.fieldId) keep(fb.setPlace(book, state.fieldId, place));
      draw({ focus: false });
    } catch { if (mine === run) status.textContent = A.placeFail; }
  };
  return form(check, h('label', {}, A.placeAsk, input), h('button', { class: 'btn' }, A.placeGo), status);
}

function worthForm() {
  const field = (text) => { const input = h('input', { type: 'number', min: 0, step: 'any', inputmode: 'decimal' }); return [input, h('label', {}, text, input)]; };
  const [spend, a] = field(A.worthSpend), [loss, b] = field(A.worthLoss), [price, c] = field(A.worthPrice), out = h('output', {}, A.worthEmpty);
  const count = () => {
    const w = [spend, loss, price].every((i) => i.value !== '') && worth({ spend: +spend.value, loss: +loss.value, price: +price.value });
    out.textContent = w ? fill(w.covers ? A.worthYes : A.worthNo, { risk: money(w.atRisk) }) : A.worthEmpty;
  };
  const box = form(count, a, b, c, out);
  box.addEventListener('input', count);
  return box;
}

function disagreeBlock(r) {
  const area = h('div', {}), push = (p) => {
    const change = reconsider(state.facts, p, context());
    const note = change.held ? A.held : `${A.movedTitle} ${change.changed.map((x) => A.moved[x.fact]).join(', ')}${T.code === 'hi' ? '।' : '.'}`;
    go({ ...state, facts: change.facts, note, saved: change.held ? state.saved : null });
  };
  const show = (title, ...body) => { area.replaceChildren(h('p', { class: 'ask-text' }, title), ...body); };
  const t = T.problems[r.problem];
  const options = [
    t && [A.dConfirm, () => show(t.test, confirmForm((v) => push({ facts: { confirm: v } })))],
    t && state.facts.amount && [A.dAmount, () => show(t.amount, amountForm((v) => push({ facts: { amount: v } })))],
    Object.hasOwn(DATA.crops, state.facts.crop) && [A.dProblem, () => show(A.ask.problem, problemPictures((p) => push({ facts: { problem: p } })))],
    [A.dClaim, () => push({ claim: A.dClaim })],
  ].filter(Boolean);
  const open = plain(A.disagree, () => { open.remove(); show(A.disagreeTitle, choices(options)); });
  return h('section', { class: 'block' }, open, area);
}

// --- field book ---------------------------------------------------------------
function drawBook() {
  const due = fb.due(book, today()).map(({ field, entry }) => {
    const name = T.problems[entry.problem]?.name ?? '';
    const done = (value) => { keep(fb.addEntry(book, field.id, { kind: 'result', date: today(), of: entry.date, problem: entry.problem, result: value })); if (value === 'worse') shelf.prepend(h('p', { class: 'due', role: 'status' }, A.worseText)); };
    return h('div', { class: 'due' }, h('p', {}, fill(A.dueTitle, { field: `${field.name} (${name})`, date: day(entry.date) })), choices(['better', 'same', 'worse'].map((v) => [A[v], () => done(v)])));
  });
  const line = (e) => fill(A.log[e.kind === 'result' ? e.result : e.kind === 'spray' ? 'spray' : e.ending === 'expert' ? 'expert' : 'check'] ?? '', { problem: T.problems[e.problem]?.name ?? '', product: e.product ?? '' });
  const entries = book.fields.map((f) => {
    const extra = h('div', {});
    const spray = () => {
      const what = h('input', { type: 'text', maxlength: 80, required: true }), when = h('input', { type: 'date', value: today(), min: f.sown, max: today(), required: true });
      extra.replaceChildren(form(() => keep(fb.addEntry(book, f.id, { kind: 'spray', date: when.value, product: what.value.trim() })), h('label', {}, A.sprayName, what), h('label', {}, A.sprayDate, when), h('button', { class: 'btn' }, A.saveSpray)));
      what.focus();
    };
    const remove = () => extra.replaceChildren(h('p', { class: 'err' }, fill(A.removeAsk, { field: f.name })), h('div', { class: 'row' },
      plain(A.removeYes, () => { keep(fb.removeField(book, f.id)); if (state.fieldId === f.id) state = { ...state, fieldId: null, saved: null }; }, 'stop-link'), plain(A.cancel, () => extra.replaceChildren())));
    return h('section', { class: 'entry' }, h('h3', {}, f.name), h('p', { class: 'small' }, `${T.crops[f.crop] ?? ''}. ${fill(A.sownOn, { date: day(f.sown) })}`),
      h('ul', {}, [...f.log].sort((a, b) => b.date.localeCompare(a.date)).map((e) => h('li', {}, h('time', { datetime: e.date }, day(e.date)), ` ${line(e)}`))),
      plain(A.useField, () => { start(f); scrollTo({ top: 0 }); }), h('br'), plain(A.addSpray, spray), h('br'), plain(A.remove, remove, 'stop-link'), extra);
  });
  shelf.replaceChildren(...due, ...(entries.length ? entries : [h('p', {}, A.bookEmpty)]), ...(entries.length ? [h('p', { class: 'entry' }, plain(A.export, () => download(JSON.stringify(book, null, 2), 'application/json', 'furrow-field-book.json')))] : []));
}

// --- read aloud ---------------------------------------------------------------
function offerListen() {
  const voice = globalThis.speechSynthesis?.getVoices().find((v) => v.lang.replace('_', '-').toLowerCase().startsWith(T.code));
  const b = app.querySelector('.listen');
  if (!voice || !b) return;
  b.hidden = false;
  b.onclick = () => {
    const speaking = b.textContent === A.stopListen;
    speechSynthesis.cancel();
    if (speaking) return;
    const text = [...app.querySelectorAll('[data-say]')].map((e) => e.textContent).join('. ');
    const u = Object.assign(new SpeechSynthesisUtterance(text), { voice, lang: T.voice, rate: 0.92 });
    u.onend = u.onerror = () => { b.textContent = A.listen; };
    b.textContent = A.stopListen;
    speechSynthesis.speak(u);
  };
}
globalThis.speechSynthesis?.addEventListener?.('voiceschanged', offerListen);

start();
drawBook();
