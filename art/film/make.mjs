// Draws the walkthrough (launch.mjs draws the short films):  node scripts/build.mjs && PORT=4180 node scripts/serve.mjs   then   PLAYWRIGHT=<folder of playwright-core> node art/film/make.mjs walkthrough
// The home page scene and the agent page run in frames on a stage page, on a clock this script moves, so every frame is exact.
// Add --stills to save one picture per shot and no film, or --parts=0,2 to draw only some parts again (--parts=none only joins them). Needs Chrome and ffmpeg.
// It also writes when each button is pressed to art/film/cues.json; --cues does only that. The last step adds the sound; to change only the sound, run sound.mjs by itself.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fillIn, films, length } from './films.mjs';
import { addSound } from './sound.mjs';
import cases from '../../content/cases.json' with { type: 'json' };

const FPS = 30, SITE = process.env.SITE ?? 'http://127.0.0.1:4180', FADE = 0.35, AT_ONCE = 3;
const name = process.argv[2], stills = process.argv.includes('--stills'), cuesOnly = process.argv.includes('--cues'), film = films[name];
const only = process.argv.find((a) => a.startsWith('--parts='))?.slice(8).split(',').map(Number);
if (!film || film.launch) throw new Error(`Which film? ${Object.keys(films).filter((k) => !films[k].launch).join(', ')}. The short films are drawn by launch.mjs.`);
const { chromium } = createRequire(`${process.env.PLAYWRIGHT}/`)('playwright-core');
const [W, H] = film.size, tall = H > W, tmp = `art/film/.tmp/${name}`;
const total = cases.length ?? cases.cases.length;
if (!only && !cuesOnly) rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

const phone = tall ? { x: 32, y: 296, w: 476, h: 632, zoom: 476 / 375 } : { x: 730, y: 50, w: 465, h: 620, zoom: 465 / 375 };
const stage = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/styles.css"><style>
html, body { margin: 0; height: 100%; overflow: hidden; background: var(--paper); }
iframe { position: absolute; border: 0; } #scene { left: 0; top: ${tall ? 90 : 0}px; width: ${W}px; height: ${H}px; }
#hold { position: absolute; left: ${phone.x}px; top: ${phone.y}px; width: ${phone.w}px; height: ${phone.h}px; overflow: hidden; outline: 1px solid var(--line); background: var(--paper); }
#phone { left: 0; top: 0; width: 375px; height: ${phone.h / phone.zoom}px; transform-origin: 0 0; transform: scale(${phone.zoom}); }
#tap { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; background: rgb(31 122 61 / .28); border: 2px solid #1f7a3d; opacity: 0; box-sizing: border-box; }
#say { position: absolute; left: ${tall ? 32 : 64}px; width: ${tall ? 476 : 500}px; ${tall ? 'top: 52px' : 'top: 0; height: 100%; display: flex; flex-direction: column; justify-content: center'}; color: var(--ink); }
#say.big { ${tall ? '' : 'justify-content: flex-start; top: 76px;'} width: ${tall ? 476 : 640}px; }
#say h1 { margin: 0; font-size: ${tall ? 104 : 128}px; line-height: 1; letter-spacing: -.07em; font-weight: 400; }
#say h2 { margin: 0; font-size: ${tall ? 44 : 50}px; line-height: 1.08; letter-spacing: -.04em; font-weight: 400; }
#say p { margin: ${tall ? 14 : 20}px 0 0; font-size: ${tall ? 24 : 25}px; line-height: 1.42; max-width: 21em; }
#say .count, #say .from { font-size: 19px; line-height: 1.4; color: var(--soft); } #say .count { margin: 0 0 14px; }
</style><iframe id="scene" src="/?scene=on"></iframe><div id="hold"><iframe id="phone" src="/agent"></iframe><div id="tap"></div></div><div id="say"></div>`;

/** Runs in every frame of the page before its own code: time moves only when the film says so. */
const clock = () => {
  if (window === top) return;
  let now = 1000, waiting = new Map(), id = 0;
  window.requestAnimationFrame = (f) => (waiting.set(++id, f), id);
  window.cancelAnimationFrame = (n) => waiting.delete(n);
  window.__tick = (ms) => { now += ms; const list = [...waiting.values()]; waiting.clear(); list.forEach((f) => f(now)); };
  Object.defineProperty(Navigator.prototype, 'serviceWorker', { get: () => undefined });
};
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

async function part(shots, index, browser) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: film.scale, serviceWorkers: 'block' });
  const page = await ctx.newPage(); page.setDefaultTimeout(30000);
  await page.addInitScript(clock);
  await page.route('**/film-stage', (r) => r.fulfill({ contentType: 'text/html', body: stage }));
  await page.goto(`${SITE}/film-stage`);
  const frame = async (sel) => (await page.locator(sel).elementHandle()).contentFrame();
  const scene = await frame('#scene'); let app = await frame('#phone');
  const plain = async () => { await app.waitForLoadState('load'); await app.addStyleTag({ content: 'header, .skip, .small-title, footer, #book { display: none !important } main, .desk { padding-top: 14px !important; margin-top: 0 !important } html { scrollbar-width: none } * { transition: none !important; caret-color: transparent !important }' }); await app.evaluate(() => document.fonts.ready); };
  await scene.addStyleTag({ content: 'header, footer, main section, .skip { visibility: hidden !important } html { scrollbar-width: none } .scene { opacity: 1 !important; transition: none !important }' });
  await scene.waitForSelector('.scene'); await page.waitForTimeout(700);
  await scene.evaluate(() => { for (let i = 0; i < 4; i++) __tick(16); });
  await plain();

  const encode = !stills && !cuesOnly && spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-g', '90', '-threads', '4', `${tmp}/${index}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  let shown = '', picture = null, drawn = 0, frames = 0;
  const presses = [], partStart = film.parts.slice(0, index).flat().reduce((sum, s) => sum + s.secs, 0);

  // --- the app: each step knows how long it takes and what it does on the way
  const top = () => app.evaluate(() => scrollY), scroll = (y) => app.evaluate((v) => scrollTo(0, v), y);
  const words = (text) => app.locator('#app button, #app h3, #app h2, #app dt, #app strong, #app b, #app span').filter({ hasText: text }).filter({ visible: true });
  const find = async ([kind, what]) => {
    if (kind === 'choose') return app.locator('#app .choices button').nth(what);
    if (kind === 'fill') return app.locator('#app input:visible').nth(what[0]);
    const exact = app.locator('#app').getByText(what, { exact: true }).filter({ visible: true }), n = await exact.count();
    return n ? exact.first() : words(what).first();
  };
  const press = async (step) => {
    const el = await find(step);
    if (step[0] === 'fill') await el.fill(step[1][1]); else if (step[0] !== 'show') await el.evaluate((e) => (e.closest('button') ?? e).click());
    await page.waitForTimeout(60); await app.evaluate(() => { document.activeElement?.blur?.(); __tick(16); });
  };
  function* spread(secs) { const n = Math.max(1, Math.round(secs * FPS)); for (let i = 1; i <= n; i++) yield i / n; }
  async function* act(steps) {
    for (const step of steps) {
      if (step[0] === 'wait') { for (const _ of spread(step[1])) yield {}; continue; }
      let from = await top(), to = from, el = null;
      if (step[0] === 'down') to = from + step[1];
      else {
        el = await find(step); await el.waitFor();
        const box = await el.evaluate((e) => { const b = (e.closest('button') ?? e).getBoundingClientRect(); return [b.top, b.bottom, innerHeight]; });
        if (step[0] === 'show') to = from + box[0] - 40; else if (box[0] < 20 || box[1] > box[2] - 20) to = from + (box[0] + box[1]) / 2 - box[2] * 0.55;
      }
      to = Math.max(0, Math.min(to, await app.evaluate(() => document.documentElement.scrollHeight - innerHeight)));
      if (Math.abs(to - from) > 1) for (const t of spread(Math.min(1.1, 0.35 + Math.abs(to - from) / 900))) { await scroll(from + (to - from) * ease(t)); yield {}; }
      if (step[0] === 'show' || step[0] === 'down') continue;
      const at = await el.evaluate((e) => { const b = (e.closest('button') ?? e).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
      const dot = (o) => ({ tap: [at[0] * phone.zoom, at[1] * phone.zoom, o] });
      for (const t of spread(0.25)) yield dot(t);
      presses.push({ at: Number((partStart + frames / FPS).toFixed(3)), kind: step[0] === 'fill' ? 'type' : 'tap' });
      await press(step);
      for (const t of spread(0.2)) yield dot(1 - t);
    }
  }

  let first = true;
  for (const [n, shot] of shots.entries()) {
    const count = Math.round(shot.secs * FPS), [head, text, from] = shot.say, inApp = Boolean(shot.act);
    if (shot.page) { await app.goto(SITE + shot.page); app = await frame('#phone'); await plain(); }
    for (const step of shot.before ?? []) await press(step);
    await page.evaluate(({ head, text, from, count, big, inApp }) => {
      const say = document.querySelector('#say'), add = (tag, words, cls = '') => { if (words) say.append(Object.assign(document.createElement(tag), { textContent: words, className: cls })); };
      say.replaceChildren(); say.className = big ? 'big' : '';
      add('p', count, 'count'); add(big ? 'h1' : 'h2', head); add('p', text); add('p', from, 'from');
      document.querySelector('#scene').style.visibility = inApp ? 'hidden' : ''; document.querySelector('#hold').style.visibility = inApp ? '' : 'hidden';
    }, { head, text: fillIn(text, total), from, count: shot.count, big: shot.big, inApp });
    const steps = inApp ? act(shot.act) : null, before = shots[n - 1], after = shots[n + 1];
    if (cuesOnly && shot.view) { frames += count; continue; }
    if (shot.view && (first || !before?.view)) await place(shot.view[0], 60);
    first = false;
    for (let i = 0; i < count; i++) {
      const t = i / FPS, left = shot.secs - t, show = Math.min(1, t / FADE, Math.max(0, left - 1 / FPS) / FADE);
      // The words fade on every shot. The picture fades only when it changes between the farm and the phone.
      const cut = (other, d) => (other && Boolean(other.act) === inApp && !(shot.page && other === before) && !after?.page ? 1 : Math.min(1, d / FADE));
      const all = Math.min(cut(before, t), cut(after, Math.max(0, left - 1 / FPS)));
      let state = {};
      if (shot.view) await place(shot.view[0] + (shot.view[1] - shot.view[0]) * ease(Math.min(1, t / (shot.secs * 0.85))), 2);
      else { const next = await steps.next(); state = next.value ?? {}; if (i === count - 1 && !next.done && !(await steps.next()).done) console.warn(`${name} part ${index}: "${head}" is too short for its steps`); }
      frames++;
      if (cuesOnly) continue;
      if (stills && i !== Math.round(count * 0.8)) continue;
      const still = await page.evaluate(({ show, all, tap }) => {
        document.querySelector('#say').style.opacity = show;
        for (const id of ['#scene', '#hold']) document.querySelector(id).style.opacity = all;
        const dot = document.querySelector('#tap'); dot.style.opacity = tap?.[2] ?? 0; if (tap) { dot.style.left = `${tap[0]}px`; dot.style.top = `${tap[1]}px`; }
        return `${show} ${all} ${tap}`;
      }, { show, all, tap: state.tap });
      const key = `${n} ${still} ${inApp ? `${await top()} ${await app.evaluate(() => document.body.innerText.length)}` : `${Math.round((await scene.evaluate(() => scrollY)) * 4)}`}`;
      if (key !== shown || !picture) { picture = await page.screenshot({ type: 'jpeg', quality: 96 }); shown = key; drawn++; }
      if (stills) writeFileSync(`${tmp}/${index}-${String(n).padStart(2, '0')}.jpg`, picture);
      else if (!encode.stdin.write(picture)) await once(encode.stdin, 'drain');
    }
  }
  if (encode) { encode.stdin.end(); const [code] = await once(encode, 'close'); if (code) throw new Error(`ffmpeg ended with ${code}`); }
  await ctx.close();
  cues[index] = presses;
  return drawn;

  /** Puts the camera at a stop on the home page (0 is the opening, 2 to 7 the checks, 8 the whole farm). */
  async function place(at, ticks) {
    await scene.evaluate(({ at, ticks }) => {
      const gap = innerWidth <= 900 ? innerHeight * 0.78 : 0;
      const stops = [0, ...[...document.querySelectorAll('[data-view]')].map((el) => { const r = el.getBoundingClientRect(); return scrollY + (gap ? r.bottom - gap / 2 : (r.top + r.bottom) / 2) - innerHeight / 2; })];
      const a = Math.min(Math.floor(at), stops.length - 2);
      scrollTo(0, stops[a] + (stops[a + 1] - stops[a]) * (at - a)); dispatchEvent(new Event('scroll'));
      for (let i = 0; i < ticks; i++) __tick(1000 / 60);
    }, { at, ticks });
  }
}

const cues = [], began = Date.now(), jobs = film.parts.map((shots, i) => [shots, i]).filter(([, i]) => !only || only.includes(i)), browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let job; (job = jobs.shift());) console.log(`part ${job[1]}: ${await part(...job, browser)} pictures drawn`); }));
await browser.close();
if (!only) {
  const file = 'art/film/cues.json', all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  writeFileSync(file, `${JSON.stringify({ ...all, [name]: cues.flat() }, null, 1)}\n`);
}
if (!stills && !cuesOnly) {
  writeFileSync(`${tmp}/list.txt`, film.parts.map((_, i) => `file '${i}.mp4'`).join('\n'));
  mkdirSync(film.file.replace(/\/[^/]+$/, ''), { recursive: true });
  const ffmpeg = async (...args) => { const [code] = await once(spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' }), 'close'); if (code) throw new Error(`ffmpeg ended with ${code}`); };
  // Films on the site are made smaller again, because many farmers pay for data. They also get a still picture to show before playing.
  const site = film.file.startsWith('site/');
  await ffmpeg('-f', 'concat', '-i', `${tmp}/list.txt`, ...(site ? ['-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '29'] : ['-c', 'copy']), '-movflags', '+faststart', film.file);
  if (site) await ffmpeg('-ss', '3', '-i', film.file, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '5', film.file.replace('.mp4', '.jpg'));
  const { lufs, peak } = addSound(name);
  console.log(`sound: ${lufs} LUFS, peak ${peak} dB`);
}
console.log(`${name}: ${length(film)} s of film in ${Math.round((Date.now() - began) / 1000)} s`);
