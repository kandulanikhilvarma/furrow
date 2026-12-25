// Draws a launch film:  node scripts/build.mjs && PORT=4180 node scripts/serve.mjs   then   PLAYWRIGHT=<folder of playwright-core> node art/film/launch.mjs main
// Chrome opens the stage (stage.mjs) with the real app and the real farm in it. This script asks for every frame by its time, so nothing depends on how fast the computer is.
// It draws two shots at a time. A computer with plenty of memory can do more: AT_ONCE=4.
// Add --stills to save pictures of each shot and no film, --shots=3,9 to draw only some shots again, or --shots=none to only join them and add the sound. Needs Chrome and ffmpeg.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { films, length } from './films.mjs';
import { addSound } from './sound.mjs';
import cases from '../../content/cases.json' with { type: 'json' };

const FPS = 60, AT_ONCE = Number(process.env.AT_ONCE ?? 2), SITE = process.env.SITE ?? 'http://127.0.0.1:4180', name = process.argv[2], film = films[name];
const flag = (f) => process.argv.find((a) => a.startsWith(`--${f}`)), stills = flag('stills'), only = flag('shots=')?.slice(8).split(',').map(Number);
if (!film?.launch) throw new Error(`Which film? ${Object.keys(films).filter((k) => films[k].launch).join(', ')}. The walkthrough is drawn by make.mjs.`);
const { chromium } = createRequire(`${process.env.PLAYWRIGHT}/`)('playwright-core');
const [W, H] = film.size, shots = film.parts.flat(), tmp = `art/film/.tmp/${name}`, starts = shots.map((_, i) => shots.slice(0, i).reduce((n, s) => n + s.secs, 0));
mkdirSync(tmp, { recursive: true });

// The farm's own code draws the farm. For the films it also takes a camera from outside, can draw at night, and can draw many farms in one picture.
let farm = (await (await fetch(`${SITE}/js/scene.mjs`)).text()).replaceAll('\r\n', '\n');
const swap = (from, to) => { if (!farm.includes(from)) throw new Error(`site/js/scene.mjs has changed. launch.mjs can no longer find: ${from}`); farm = farm.replaceAll(from, to); };
swap('const PAPER = [0.969, 0.98, 0.961];', "const NIGHT = location.search.includes('night'), PAPER = NIGHT ? [0.043, 0.106, 0.067] : [0.969, 0.98, 0.961];");
swap('vec3(.74, .86, .73), vec3(.955, .976, .945)', "${NIGHT ? 'vec3(.05, .14, .085), vec3(.13, .29, .18)' : 'vec3(.74, .86, .73), vec3(.955, .976, .945)'}");
swap('gl.uniform3f(u.uInk, 0.086, 0.42, 0.2)', 'gl.uniform3f(u.uInk, ...(NIGHT ? [0.62, 0.9, 0.66] : [0.086, 0.42, 0.2]))');
swap('gl.uniform3f(u.uInk, 0.1, 0.45, 0.22)', 'gl.uniform3f(u.uInk, ...(NIGHT ? [0.6, 0.88, 0.64] : [0.1, 0.45, 0.22]))');
swap('[a, b, t] = between(stops, y), v = views[a]', '[a, b, t] = between(stops, y), v = window.__view ?? views[a]');
swap('far = 400', 'far = 1600');
swap('antialias: devicePixelRatio < 2', 'antialias: true');
swap('if (!asked && farm) asked = ', 'if (false) asked = '); // it draws only when the film asks for a frame
swap('...chart)', '...(window.__chart ?? chart))');
swap('gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);', 'if (!window.__keep) gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);');
swap('gl.uniform1f(u.uRatio, ratio)', 'gl.uniform1f(u.uRatio, ratio * (window.__dots ?? 1))');
swap('u = use(dot);', 'if (window.__bare) { gl.depthMask(true); return; } u = use(dot);');
swap('requestAnimationFrame(() => canvas.classList', 'window.__draw = (view, at, keep, bare) => { Object.assign(window, { __view: view, __chart: at, __keep: keep, __bare: bare }); draw(0); }; requestAnimationFrame(() => canvas.classList');

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', `--force-device-scale-factor=${film.scale}`] }); // without the scale here, the quick way of taking a picture below gives small ones
async function open() {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: film.scale, serviceWorkers: 'block', locale: 'en-IN' });
  await ctx.route('**/js/scene.mjs', (r) => r.fulfill({ contentType: 'text/javascript', body: farm }));
  await ctx.route('**/film-stage', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/styles.css"><body><script type="module" src="/film-stage.mjs"></script>' }));
  await ctx.route('**/film-stage.mjs', (r) => r.fulfill({ contentType: 'text/javascript', body: readFileSync('art/film/stage.mjs', 'utf8') }));
  const page = await ctx.newPage(); page.on('pageerror', (e) => console.error('page:', e.message));
  await page.goto(`${SITE}/film-stage`); await page.waitForFunction('window.stage'); await page.evaluate(() => stage.start());
  return { page, chrome: await ctx.newCDPSession(page) };
}
async function draw({ page, chrome }, i) {
  const shot = shots[i], count = Math.round(shot.secs * FPS);
  await page.evaluate(([s, o, n]) => stage.load(s, o, n), [shot, starts[i], cases.cases.length]);
  const picture = async () => Buffer.from((await chrome.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true })).data, 'base64');
  const first = await picture(), wide = first.readUInt16BE(first.indexOf(Buffer.from([0xff, 0xc0])) + 7);
  if (wide !== W * film.scale) throw new Error(`the picture is ${wide} wide, not ${W * film.scale}`);
  if (stills) {
    const wanted = [0.12, 0.5, 0.92].map((t) => Math.round(t * count));
    for (let f = 0; f < count; f++) if (f % 4 === 0 || wanted.includes(f)) { await page.evaluate((s) => stage.frame(s), f / FPS); if (wanted.includes(f)) writeFileSync(`${tmp}/still-${String(i).padStart(2, '0')}-${wanted.indexOf(f)}.jpg`, await picture()); }
    return;
  }
  const encode = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-threads', '1', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', '-threads', '2', `${tmp}/${i}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < count; f++) { await page.evaluate((s) => stage.frame(s), f / FPS); if (!encode.stdin.write(await picture())) await once(encode.stdin, 'drain'); }
  encode.stdin.end(); const [code] = await once(encode, 'close'); if (code) throw new Error(`ffmpeg ended with ${code}`);
}

const began = Date.now(), jobs = shots.map((_, i) => i).filter((i) => !only || only.includes(i)).sort((a, b) => shots[b].secs - shots[a].secs);
await Promise.all(Array.from({ length: Math.min(AT_ONCE, jobs.length) }, async () => { const at = await open(); for (let i; (i = jobs.shift()) !== undefined;) await draw(at, i).catch((e) => { throw new Error(`shot ${i} "${shots[i].say[0]}": ${e.message}`); }); }));
await browser.close();
if (!stills) {
  // The sounds of the buttons come from the same times as the taps.
  const file = 'art/film/cues.json', all = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const cues = shots.flatMap((s, i) => (s.app?.do ?? []).map(([at, kind, , , long]) => ({ at: Number((starts[i] + at).toFixed(3)), kind: kind === 'fill' || kind === 'type' ? 'type' : 'tap', ...(long && { long }) })));
  writeFileSync(file, `${JSON.stringify({ ...all, [name]: cues }, null, 1)}\n`);
  writeFileSync(`${tmp}/list.txt`, shots.map((_, i) => `file '${i}.mp4'`).join('\n'));
  mkdirSync(film.file.replace(/\/[^/]+$/, ''), { recursive: true });
  const ffmpeg = async (...args) => { const [code] = await once(spawn('ffmpeg', ['-y', '-loglevel', 'error', ...args], { stdio: 'inherit' }), 'close'); if (code) throw new Error(`ffmpeg ended with ${code}`); };
  // The film on the site is made smaller, because many farmers pay for data. Social sites squeeze a film again, so those copies stay sharper.
  const site = film.file.startsWith('site/');
  await ffmpeg('-f', 'concat', '-i', `${tmp}/list.txt`, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', site ? '27' : '22', '-g', '120', '-movflags', '+faststart', film.file);
  if (site) await ffmpeg('-ss', '1', '-i', film.file, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '4', film.file.replace('.mp4', '.jpg'));
  const { lufs, peak } = addSound(name);
  console.log(`sound: ${lufs} LUFS, peak ${peak} dB`);
}
console.log(`${name}: ${length(film)} s of film in ${Math.round((Date.now() - began) / 1000)} s`);
