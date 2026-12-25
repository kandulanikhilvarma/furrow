// The stage of a launch film. It runs in Chrome; launch.mjs opens it and asks for one frame after another.
// Everything here is worked out from the time in the shot, so the same second always gives the same picture.
// The app and the farm are the real pages, in frames. The stage only moves the camera, taps the buttons and sets the words.

const NIGHT = { paper: '#0b1b11', ink: '#f7faf5', soft: '#a9c9ae' }, DAY = { paper: '#f7faf5', ink: '#12301f', soft: '#5a7063' };
const APP = 390, TALL = 3400, WINDOW = 800; // the app is 390 wide; the whole page is laid out at once and seen through a window 800 high
const W = innerWidth, H = innerHeight, WIDE = W > H, REEL = H / W > 1.5;

const clamp = (t) => Math.min(1, Math.max(0, t)), mix = (a, b, t) => a + (b - a) * t;
const out = (t) => 1 - (1 - clamp(t)) ** 4, both = (t) => { t = clamp(t); return t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2; };
const make = (tag, cls, parent, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; parent.append(e); return e; };

// --- the farm ------------------------------------------------------------------------------------------------------
const STOPS = [5, 10.5, 16, 21.5, 27, 32.5], NONE = [0, 0, 0, 0, 0, 0], ALL = [1, 1, 1, 1, 1, 1, 1, 1];
const LEFT = WIDE ? [0.36, 0.56] : [-1, -0.5];
/** One camera, as the farm's own code wants it: eye, look, angle, shift, how far the dots have become a chart, where the picture fades on the left, what to show. */
const cam = (eye, look, fov, shift, show, { chart = 0, left = [-1, -0.5], wide = 0 } = {}) => [...eye, ...look, fov, ...shift, chart, ...left, wide, ...show];
const walkIn = (s) => cam([0.4, -7 + 1.2 * s, 1.35], [0.4, 10 + 1.2 * s, 1.75], WIDE ? 42 : 56, [0, WIDE ? -0.46 : REEL ? -0.3 : -0.4], [...NONE, 0.85, 0]);
const beside = (n) => { // the camera next to one of the six things, or between two of them
  const a = Math.floor(clamp(n / 5) * 5), t = n - a, y = mix(STOPS[a], STOPS[Math.min(5, a + 1)], t), back = WIDE ? 1 : 1.12;
  return { y, back, show: STOPS.map((_, i) => clamp(1.25 - Math.abs(i - n) * 1.25)) };
};
const around = (turn, far, high) => [Math.sin(turn) * far, 19 - Math.cos(turn) * far, high];

/** Each scene gets the seconds into the shot and its length, and returns what to draw. "far" draws a whole country of farms. */
const SCENES = {
  none: () => null,
  night: (s, _, offset) => ({ night: true, view: walkIn(s + offset) }),
  dawn: (s, _, offset) => ({ night: true, view: walkIn(s + offset), sun: both((s - 0.05) / 1.3) }),
  field: (s, _, offset) => ({ view: cam([0.4 + 0.15 * s, -5 + 0.5 * s + (offset % 9) * 0.2, 1.5], [1.2, 12, 1.7], WIDE ? 42 : 56, [WIDE ? 0.4 : 0, WIDE ? -0.1 : 0.12], [...NONE, 0.35, 0.3], { left: LEFT }), quiet: true }),
  check: (s, secs, _, i) => {
    const n = i === 0 ? 0 : mix(i - 1, i, out(s / 0.55)), { y, back, show } = beside(n), near = 1.05 - 0.1 * out(s / secs) + (i === 0 ? 0.5 * (1 - out(s / 0.6)) : 0);
    return { view: cam([(-3 + 1.5 * (s / secs)) * back * near, y - 5.4 * back * near, 2.25], [0.95, y, 1.12], 36, [WIDE ? 0.4 : 0, WIDE ? -0.02 : REEL ? -0.26 : -0.52], [...show, 0.6, 0.5], { left: LEFT }) };
  },
  chart: (s) => ({ view: cam([0.4, -5 + s * 0.4, 2], [0.4, 10, 1.9], WIDE ? 42 : 56, [WIDE ? 0.42 : 0, WIDE ? 0.05 : -0.2], [...NONE, 0.6 * (1 - out(s / 0.6)), 0], { chart: both((s + 0.1) / 1.25), left: LEFT }),
    chart: WIDE ? [690, 130, 500, 460] : [50, H * 0.42, W - 100, H * (REEL ? 0.42 : 0.5)] }),
  many: (s, secs) => {
    const t = both((s + 0.35) / (secs * 0.9)), far = mix(52, 330, t), high = mix(30, 235, t);
    return { view: cam(around(0.75 - 0.25 * (s / secs), far, high), [0, mix(19, 60, t), 0], 34, [0, WIDE ? -0.3 : -0.35], ALL, { wide: 1 }), far: t };
  },
  one: (s, secs) => ({ view: cam(around(0.55 + 0.3 * out(s / secs) - 0.9 * (1 - out(s / 1.1)), (WIDE ? 62 : 74) + 60 * (1 - out(s / 1.1)), (WIDE ? 40 : 50) + 40 * (1 - out(s / 1.1))), [0, 19, 0], WIDE ? 36 : 40, WIDE ? [0.42, -0.08] : [0, REEL ? -0.36 : -0.58], ALL, { wide: 1, left: WIDE ? [0.3, 0.46] : LEFT }) }),
};

// --- the page ------------------------------------------------------------------------------------------------------
const base = WIDE ? 1.08 : W / APP * 0.94;
const zoomOf = (z) => base * (WIDE ? z : Math.min(1.02, 0.86 + (z - 1) * 0.3));
document.head.append(Object.assign(document.createElement('style'), { textContent: `
html, body { margin: 0; height: 100%; overflow: hidden; background: ${DAY.paper}; }
.farm { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.sun { position: absolute; border: 3px solid #8fbb8c; border-radius: 50%; box-sizing: border-box; }
.space { position: absolute; inset: 0; perspective: 1500px; }
.device { position: absolute; left: 0; top: 0; width: ${APP}px; height: ${WINDOW}px; transform-origin: 0 0; transform-style: preserve-3d; }
.edge { position: absolute; inset: 0; background: #c3d6c1; outline: 1px solid #9fbd9f; transform: translateZ(-16px); }
.glass { position: absolute; inset: 0; overflow: hidden; background: ${DAY.paper}; outline: 1.5px solid #8fb08f; }
.glass iframe { position: absolute; left: 0; top: 0; width: ${APP}px; height: ${TALL}px; border: 0; }
.ring { position: absolute; width: 52px; height: 52px; margin: -26px 0 0 -26px; border-radius: 50%; background: rgb(31 122 61 / .3); border: 2.5px solid #1f7a3d; box-sizing: border-box; }
.red { position: absolute; inset: 0; background: #b3261e; }
.haze { position: absolute; inset: 0; }
.words { position: absolute; }
.words > * { margin: 0; font-weight: 400; }
.word { display: inline-block; overflow: hidden; vertical-align: top; padding: .12em .06em .2em 0; margin: -.12em 0 -.2em; }
.word > span { display: inline-block; }
.head { text-wrap: balance; }
.sub { line-height: 1.34; text-wrap: pretty; }
.from, .limit, .count { line-height: 1.4; }
.steps { display: flex; gap: ${WIDE ? 12 : 10}px; }
.steps i { width: ${WIDE ? 38 : 34}px; height: ${WIDE ? 38 : 34}px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 18px; line-height: 1; box-sizing: border-box; }
` }));
const farms = { night: make('iframe', 'farm', document.body), day: make('iframe', 'farm', document.body) };
farms.night.src = '/?scene=on&night'; farms.day.src = '/?scene=on';
const sun = make('div', 'sun', document.body), space = make('div', 'space', document.body), haze = make('div', 'haze', document.body), red = make('div', 'red', document.body), words = make('div', 'words', document.body);
const devices = [0, 1, 2].map(() => { const box = make('div', 'device', space); make('div', 'edge', box); const glass = make('div', 'glass', box); return { box, glass, page: make('iframe', '', glass), ring: make('div', 'ring', glass) }; });

const PLAIN = `header, .skip, .small-title, footer, #book { display: none !important } main, .desk, .doc { padding-top: 22px !important; margin-top: 0 !important }
html { overflow: hidden !important } * { transition: none !important; caret-color: transparent !important }`;
const ready = (frame, test) => new Promise((done, fail) => { let left = 1200; const look = () => { let ok; try { ok = test(frame.contentWindow); } catch { ok = false; } if (ok) done(); else if (left--) setTimeout(look, 40); else fail(new Error(`${frame.src} did not load`)); }; look(); });
async function open(device, path) {
  device.page.src = 'about:blank'; await ready(device.page, (w) => w.location.href === 'about:blank');
  device.page.src = path;
  await ready(device.page, (w) => w.location.pathname === path && w.document.readyState === 'complete' && (path === '/proof' || w.document.querySelector('#app h2')));
  const doc = device.page.contentDocument;
  doc.head.append(Object.assign(doc.createElement('style'), { textContent: PLAIN }));
  await doc.fonts.ready;
}

// --- the app -------------------------------------------------------------------------------------------------------
/** The smallest thing on the page that says these words. */
function find(doc, what) {
  if (what.startsWith('.')) return doc.querySelector(what);
  const hits = [...doc.querySelectorAll('#app button, #app h2, #app h3, #app p, #app strong, #app b, #app label')].filter((e) => e.textContent.includes(what) && e.getClientRects().length);
  const same = hits.filter((e) => e.textContent.trim() === what), best = (same.length ? same : hits).sort((a, b) => a.textContent.length - b.textContent.length)[0];
  if (!best) throw new Error(`Nothing on the page says "${what}". It says: ${doc.querySelector('#app')?.innerText.slice(0, 300)}`);
  return best;
}
const target = (doc, [kind, what]) => (kind === 'choose' ? doc.querySelectorAll('#app .choices button')[what] : kind === 'fill' || kind === 'type' ? doc.querySelectorAll('#app input')[what] : (find(doc, what).closest('button') ?? find(doc, what)));
const centre = (e) => { const b = (e.closest('button, .halt, .moved') ?? e).getBoundingClientRect(), top = e.ownerDocument.defaultView.scrollY; return [b.left + b.width / 2, b.top + b.height / 2 + top]; };
function step(doc, [kind, what, text]) {
  const e = target(doc, [kind, what]);
  if (kind === 'fill') e.value = text; else if (kind !== 'type') e.click();
  doc.activeElement?.blur?.(); doc.defaultView.scrollTo(0, 0);
}

// --- one shot ------------------------------------------------------------------------------------------------------
let shot, state, set;
/** Lays out the words of a shot, each in its own small window so it can rise into view. */
function say({ say: [head, sub, from, limit], look = 'beside', count }, n) {
  const dark = shot.scene === 'night' || look === 'stop', ink = dark ? NIGHT : DAY;
  words.replaceChildren(); set = { heads: [], rest: [] };
  const size = { hook: WIDE ? 122 : 84, title: WIDE ? 210 : 158, number: WIDE ? 224 : 190, stop: WIDE ? 132 : 88, beside: WIDE ? 66 : 50 }[look] * (look === 'number' && head.length > 4 ? 0.56 : 1);
  const line = { hook: 1, title: 0.95, number: 0.95, stop: 1, beside: 1.04 }[look], tight = { title: -0.045, number: -0.03 }[look] ?? -0.035;
  if (count) { const e = make('p', 'count', words, count); e.style.cssText = `font-size:${WIDE ? 24 : 22}px;color:${ink.soft};margin-bottom:12px`; }
  const h = make('h2', 'head', words); h.style.cssText = `font-size:${size}px;line-height:${line};letter-spacing:${tight}em;color:${look === 'stop' ? '#fff' : ink.ink}`;
  const droop = shot.droop?.split(' ') ?? [];
  const list = head.split(' ');
  list.forEach((w, i) => { const box = make('span', 'word', h), inner = make('span', '', box, w); set.heads.push({ box, inner, falls: i >= list.length - droop.length }); if (i < list.length - 1) h.append(' '); });
  const add = (cls, text, px, colour, gap) => { if (!text) return; const e = make('p', cls, words, text.replace('{n}', n)); e.style.cssText = `font-size:${px}px;color:${colour};margin-top:${gap}px`; set.rest.push(e); };
  const big = look !== 'beside';
  add('sub', sub, WIDE ? (big ? 36 : 29) : (big ? 30 : 26), look === 'stop' ? '#fff' : dark ? NIGHT.ink : big ? DAY.ink : DAY.soft, WIDE ? 20 : 12);
  if (shot.end) add('sub', from, WIDE ? 36 : 31, '#1f7a3d', 8); else add('from', from, WIDE ? 24 : 20, look === 'stop' ? '#fbd9d6' : ink.soft, 12);
  add('limit', limit, WIDE ? 23 : 19, DAY.soft, WIDE ? 22 : 14);
  if (count) {
    const row = make('div', 'steps', words), now = Number(count.match(/\d+/)[0]); row.style.marginTop = WIDE ? '30px' : '18px';
    for (let i = 1; i <= 6; i++) { const dot = make('i', '', row, i); dot.style.cssText = i < now ? 'background:#1f7a3d;color:#fff' : i === now ? 'background:#1f7a3d;color:#fff' : 'border:2px solid #c3d6c1;color:#5a7063'; if (i === now) set.dot = dot; }
  }
  const box = { hook: WIDE ? [70, 64, 1140] : [34, REEL ? 130 : 52, W - 60], title: WIDE ? [66, 84, shot.end ? 560 : 1100] : [32, REEL ? 130 : 44, W - 60], number: WIDE ? [70, 54, 1000] : [34, REEL ? 124 : 42, W - 64], stop: WIDE ? [70, 200, 1140] : [34, REEL ? 330 : 190, W - 60], beside: WIDE ? [64, 0, 470] : [32, REEL ? 112 : 38, W - 60] }[look];
  words.style.cssText = `left:${box[0]}px;width:${box[2]}px;top:${box[1]}px`;
  // Paper behind the words where the picture would run under them. On upright films that is every daytime shot.
  set.under = words.offsetTop + words.offsetHeight + 8;
  const veil = WIDE ? shot.scene === 'many' && [H * 0.47, H * 0.7] : !dark && shot.scene !== 'dawn' && [set.under, set.under + 56];
  haze.style.background = veil ? `linear-gradient(${DAY.paper} ${veil[0]}px, rgb(247 250 245 / 0) ${veil[1]}px)` : 'none';
  if (WIDE && (look === 'beside' || shot.end)) words.style.top = `${Math.max(48, (H - words.offsetHeight) / 2)}px`;
}

window.stage = {
  WIDE,
  async start() {
    for (const f of Object.values(farms)) { await ready(f, (w) => w.__draw && w.document.readyState === 'complete'); const d = f.contentDocument; d.head.append(Object.assign(d.createElement('style'), { textContent: 'header, footer, main section, .skip { visibility: hidden !important } html { overflow: hidden !important } .scene { opacity: 1 !important; transition: none !important }' })); }
    await document.fonts.load('40px Pagella'); await document.fonts.ready;
  },
  /** Gets a shot ready: opens the pages it needs, takes the steps before the first frame, and sets the words. */
  async load(next, offset, n) {
    shot = next; const app = shot.app;
    const pages = app?.three ?? (app ? [app.page ?? '/agent'] : []);
    await Promise.all(pages.map((p, i) => open(devices[i], p)));
    devices.forEach((d, i) => { d.box.style.display = i < pages.length ? '' : 'none'; d.ring.style.opacity = 0; });
    if (app) for (const s of app.before ?? []) step(devices[0].page.contentDocument, s);
    state = { offset, done: 0, cams: 0, from: null, to: null, began: 0, taps: [] };
    say(shot, n);
  },
  frame(s) {
    const { secs, app, look = 'beside' } = shot, [name, arg] = shot.scene.split(' '), farm = SCENES[name](s, secs, state.offset, Number(arg));
    // the farm
    for (const [key, f] of Object.entries(farms)) {
      const on = farm && (key === 'night' ? farm.night && !(farm.sun >= 1) : !farm.night || farm.sun > 0);
      f.style.visibility = on ? '' : 'hidden';
      if (!on) continue;
      const w = f.contentWindow;
      if (farm.far === undefined) w.__draw(farm.view, farm.chart);
      else {
        // One farm becomes a country of them: the same farm drawn again and again, further out as the camera rises.
        const reach = Math.ceil(1 + farm.far * 8); let first = true;
        for (let gy = reach + 2; gy >= -2; gy--) for (let gx = -reach; gx <= reach; gx++) {
          const home = !gx && !gy, tone = home ? 1 : clamp(farm.far * 7 - Math.hypot(gx, gy) * 0.55) * mix(0.8, 0.45, clamp(Math.hypot(gx, gy) / 9));
          if (tone <= 0.02) continue;
          const v = [...farm.view]; v[0] -= gx * 40; v[3] -= gx * 40; v[1] -= gy * 62; v[4] -= gy * 62; for (let k = 13; k < 21; k++) v[k] *= tone;
          const near = 1 - clamp(farm.far * 2.2); w.__dots = near; // from far away the rows of dots on the first farm would run together into a dark block
          w.__draw(v, undefined, !first, !home || near < 0.05); w.__dots = 1; first = false;
        }
      }
      f.style.opacity = farm.quiet ? 0.55 : 1;
    }
    // sunrise: the day opens in a circle from the horizon
    const day = farms.day.style, horizon = [W * 0.5, H * (WIDE ? 0.73 : REEL ? 0.65 : 0.7)];
    if (farm?.sun !== undefined) { const r = farm.sun * Math.hypot(W, H) * 1.05; day.clipPath = `circle(${r}px at ${horizon[0]}px ${horizon[1]}px)`; sun.style.cssText = `display:${farm.sun >= 1 || r < 2 ? 'none' : 'block'};left:${horizon[0] - r}px;top:${horizon[1] - r}px;width:${2 * r}px;height:${2 * r}px`; }
    else { day.clipPath = ''; sun.style.display = 'none'; }
    red.style.display = look === 'stop' ? '' : 'none';
    if (look === 'stop') red.style.clipPath = `circle(${out((s + 0.05) / 0.3) * Math.hypot(W, H)}px at ${WIDE ? W * 0.7 : W * 0.5}px ${WIDE ? H * 0.4 : H * 0.6}px)`;
    // the app
    if (app?.three) {
      devices.forEach((d, i) => {
        const t = out((s + 0.12 - i * 0.14) / 0.6), z = WIDE ? 0.66 : base * 0.41, x = (WIDE ? [0.53, 0.705, 0.88] : [0.22, 0.5, 0.78])[i] * W, y = (WIDE ? H * 0.21 : set.under + 50) + (i - 1) * (WIDE ? 26 : 14) + (1 - t) * H * 0.8 - s * 10;
        d.box.style.transform = `translate(${x}px, ${y}px) rotateX(8deg) rotateY(${WIDE ? -16 : 0}deg) scale(${z}) translate(${-APP / 2}px, 0)`;
        d.page.style.transform = '';
      });
    } else if (app) {
      const d = devices[0], doc = d.page.contentDocument;
      for (const todo = app.do ?? []; state.done < todo.length && todo[state.done][0] <= s + 1e-6; state.done++) {
        const [at, ...todoStep] = todo[state.done];
        state.taps.push({ at, spot: centre(target(doc, todoStep)), kind: todoStep[0] });
        if (todoStep[0] === 'type') state.typing = { at, box: todoStep[1], text: todoStep[2], long: todoStep[3] };
        step(doc, todoStep);
      }
      if (state.typing) { const { at, box, text, long } = state.typing, e = doc.querySelectorAll('#app input')[box]; if (e && doc.querySelector('#app .choices') === null && s <= at + long + 0.1) e.value = text.slice(0, Math.ceil(clamp((s - at) / long) * text.length)); }
      const list = app.cam ?? [[0, 'h2', 1, 0]];
      const now = () => { const t = both((s - state.began) / state.long); return state.from.map((v, i) => mix(v, state.to[i], t)); };
      for (; state.cams < list.length && list[state.cams][0] <= s + 1e-6; state.cams++) {
        const [, what, zoom, tilt, long = 0.75] = list[state.cams], [x, y] = typeof what === 'number' ? [APP / 2, what] : centre(find(doc, what));
        const page = Math.max(WINDOW, Math.min(TALL, doc.documentElement.scrollHeight)), scroll = Math.max(0, Math.min(page - WINDOW, y - 330));
        const goal = [WIDE ? mix(APP / 2, x, 0.25) : APP / 2, y, scroll, Math.log(zoomOf(zoom)), tilt];
        state.from = state.cams ? now() : goal; state.to = goal; state.began = s; state.long = long;
      }
      const [x, y, scroll, zoom, tilt] = now(), rise = app.rise ? 1 - out((s + 0.05) / 0.7) : 0, push = 1 + 0.012 * s;
      const at = [W * (WIDE ? 0.715 : 0.5), (WIDE ? H * 0.5 : mix(set.under, H, REEL ? 0.45 : 0.6)) + rise * H * 0.9];
      d.box.style.transform = `translate(${at[0]}px, ${at[1]}px) rotateX(${tilt * 7 + rise * 30}deg) rotateY(${(WIDE ? -17 : -8) * tilt + Math.sin(s * 0.7) * 0.8}deg) rotateZ(${tilt * 1.6}deg) scale(${Math.exp(zoom) * push}) translate(${-x}px, ${-(y - scroll)}px)`;
      d.page.style.transform = `translateY(${-scroll}px)`;
      // a finger: closes in on the button, touches it, and lets go
      const todo = app.do ?? [], next = todo[state.done], coming = next && next[0] - s < 0.22 && next[1] !== 'fill' ? { t: (next[0] - s) / 0.22, spot: centre(target(doc, next.slice(1))) } : null, last = state.taps.at(-1);
      const since = last && last.kind !== 'fill' ? (s - last.at) / 0.18 : 9, ring = d.ring.style;
      if (coming && coming.t >= 0) { ring.opacity = 1 - coming.t; ring.transform = `scale(${1 + coming.t * 0.9})`; ring.left = `${coming.spot[0]}px`; ring.top = `${coming.spot[1] - scroll}px`; }
      else if (since < 1) { ring.opacity = 1 - since; ring.transform = `scale(${1 + since * 0.8})`; ring.left = `${last.spot[0]}px`; ring.top = `${last.spot[1] - scroll}px`; }
      else ring.opacity = 0;
    }
    // the words. The very first shot has them in place from the first frame, so a still preview is never empty.
    const early = state.offset === 0 ? 1 : look === 'title' && shot.scene === 'dawn' ? -0.62 : 0.1;
    set.heads.forEach(({ box, inner, falls }, i) => {
      const t = out((s + early - i * 0.05) / 0.5);
      let move = `translateY(${(1 - t) * 115}%)`;
      if (falls) { const f = s - 1.0, swing = f > 0 ? 1 - Math.exp(-f * 5) * Math.cos(f * 13) : 0; box.style.overflow = f > 0 ? 'visible' : ''; inner.style.transformOrigin = '0 80%'; move += ` rotate(${swing * 9}deg) translateY(${swing * 6}%)`; }
      inner.style.transform = move;
    });
    if (look === 'number' && shot.say[0].endsWith('×')) set.heads[0].inner.textContent = `${Math.min(5, 1 + Math.floor(Math.max(0, s - 0.1) / 0.25))}×`;
    set.rest.forEach((e, i) => { const t = out((s + early - (look === 'number' ? 0.5 : 0.28) - i * (shot.end ? 0.3 : 0.12)) / 0.5); e.style.opacity = t; e.style.transform = `translateY(${(1 - t) * 14}px)`; });
    if (set.dot) set.dot.style.transform = `scale(${1 + 0.45 * (1 - out(s / 0.45))})`;
    // a cut that lands: everything jumps forward a little and settles
    const jolt = shot.hit ? 1 + 0.035 * (1 - out(s / 0.4)) : 1;
    for (const e of [farms.night, farms.day]) e.style.transform = jolt === 1 ? '' : `scale(${jolt})`;
    words.style.transform = jolt === 1 ? '' : `scale(${1 + (jolt - 1) * 0.6})`; words.style.transformOrigin = '0 50%';
  },
};
