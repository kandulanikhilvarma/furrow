import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { films, length } from '../art/film/films.mjs';
import { script } from '../art/film/script.mjs';
import { drawn } from '../site/js/pictures.mjs';
import en from '../src/en.mjs';
import hi from '../src/hi.mjs';
import te from '../src/te.mjs';

process.chdir(new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1').replaceAll('%20', ' '));
execFileSync(process.execPath, ['scripts/build.mjs']);
const read = (f) => JSON.parse(readFileSync(`content/${f}.json`, 'utf8'));
const { problems, crops } = read('problems'), labels = read('labels'), research = read('research');
const pages = readdirSync('dist', { recursive: true }).map(String).filter((f) => f.endsWith('.html')).map((f) => [f.replaceAll('\\', '/'), readFileSync(`dist/${f}`, 'utf8')]);
const shape = (v) => (Array.isArray(v) ? v.map(shape) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v);
const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);

for (const t of [hi, te]) {
  test(`${t.name} has every text that English has, with the same blanks`, () => {
    assert.deepEqual(shape(t), shape(en));
    const blanks = (s) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    const a = strings(en), b = strings(t);
    a.forEach((s, i) => assert.equal(blanks(b[i]), blanks(s), b[i]));
  });
}

test('every problem has text, a drawing and a source', () => {
  assert.deepEqual(problems.map((p) => p.id).sort(), Object.keys(en.problems).sort());
  for (const id of [...Object.keys(crops), ...problems.map((p) => p.id)]) assert.ok(drawn.includes(id), id);
  for (const p of problems) assert.ok(p.sources.length && p.sources.every((s) => /^https?:/.test(s.url)), p.id);
});

test('no advice text names a pesticide or gives a dose', () => {
  for (const t of [en, hi, te]) for (const s of strings(t.problems)) {
    assert.doesNotMatch(s, /\d\s*(ml|g|gm|kg|l|litres?|मिली|ग्राम|किलो|लीटर|మి\.లీ|గ్రా|కిలో|లీటర్)(?![\p{L}\p{M}])/iu, s);
    for (const b of labels.banned) for (const name of [b.name, ...(b.also ?? [])]) assert.ok(!s.toLowerCase().includes(name.toLowerCase()), `${name}: ${s}`);
  }
});

test('every gap points to a source that has a link, a date and a finding', () => {
  const ids = new Set(research.sources.map((s) => s.id));
  for (const g of research.gaps) assert.ok(g.from.length && g.from.every((f) => ids.has(f)), g.gap);
  for (const s of research.sources) assert.ok(/^https:/.test(s.url) && /^\d{4}/.test(s.date) && s.finding && s.read, s.id);
});

test('every internal link and file on every page exists', () => {
  for (const [file, html] of pages) {
    for (const [, url] of html.matchAll(/(?:href|src|poster)="(\/[^"]*)"/g)) {
      const [path, id] = url.split('#');
      const target = path === '/' ? 'index.html' : /\.\w+$/.test(path) ? path.slice(1) : `${path.slice(1).replace(/\/$/, '')}.html`;
      assert.ok(existsSync(`dist/${target}`), `${file} links to ${url}`);
      if (id) assert.ok(readFileSync(`dist/${target}`, 'utf8').includes(`id="${id}"`), `${file} links to ${url}`);
    }
  }
});

test('pages are complete: language, title, one h1, no empty blanks', () => {
  assert.equal(pages.length, 10);
  for (const [file, html] of pages) {
    assert.match(html, /<html lang="(en|hi|te)">/);
    assert.match(html, /<title>[^<]+<\/title>/);
    if (file !== '404.html') assert.equal(html.match(/<h1/g).length, 1, file);
    assert.doesNotMatch(html.replace(/<script[\s\S]*?<\/script>/g, ''), /\{\w+\}|undefined|\[object/, file);
  }
});

test('films do not play by themselves, and their words are on the page', () => {
  for (const [file, name] of [['index', 'main'], ['hi', 'main'], ['te', 'main'], ['about', 'walkthrough']]) {
    const html = readFileSync(`dist/${file}.html`, 'utf8'), film = html.match(/<figure class="film">[\s\S]*?<\/figure>/)[0];
    assert.match(film, /<video controls playsinline preload="none"/);
    assert.doesNotMatch(film, /autoplay/);
    assert.equal(film.match(/<li>/g).length, films[name].parts.flat().length, file);
  }
});

test('every film has a sound track, and its button sounds fall inside it', () => {
  const cues = JSON.parse(readFileSync('art/film/cues.json', 'utf8'));
  for (const [name, film] of Object.entries(films)) {
    assert.ok(readFileSync(film.file).includes('soun'), `${film.file} is silent: run node art/film/sound.mjs ${name}`);
    const at = cues[name].map((c) => c.at);
    assert.ok(at.length && at.every((t, i) => t > (at[i - 1] ?? 0) && t < length(film)), name);
  }
});

test('the voice-over script matches the films', () => {
  assert.equal(readFileSync('docs/film-script.md', 'utf8').replaceAll('\r\n', '\n'), script(read('cases').cases.length));
});

test('the test results page shows every case', () => {
  const html = readFileSync('dist/proof.html', 'utf8');
  assert.equal(html.match(/<tr class="(pass|fail)"/g).length, read('cases').cases.length);
});
