// The farm behind the home page. The scroll position picks the camera; nothing moves on its own.
// If anything here cannot run, the page keeps its still pictures and its normal layout.
const root = globalThis.document?.documentElement;
const story = globalThis.document?.querySelector('.story');
const SOWN = 1, RAIN = 38, SPRAY = 52, NOW = 71, COLS = 12, ROWS = 10;
const PAPER = [0.969, 0.98, 0.961];

const noise = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

/** Should this device draw the scene at all? `?scene=on` and `?scene=off` override it for testing. */
export function wanted({ search, reduced, saveData, memory }) {
  const asked = new URLSearchParams(search).get('scene');
  if (asked === 'on' || asked === 'off') return asked === 'on';
  return !reduced && !saveData && !(memory < 4);
}

/** Which two views the page is between, and how far. Each view holds still for a while before the next one starts. */
export function between(stops, y) {
  if (y <= stops[0]) return [0, 0, 0];
  for (let i = 1; i < stops.length; i++) {
    if (y >= stops[i]) continue;
    const t = (y - stops[i - 1]) / (stops[i] - stops[i - 1]);
    return [i - 1, i, ease(Math.min(1, Math.max(0, (t - 0.16) / 0.68)))];
  }
  return [stops.length - 1, stops.length - 1, 0];
}

/** Moves the eye through the world: camera to clip space, z up. `shift` slides the picture across the screen. */
export function camera({ eye, look, fov, shift }, aspect, near = 0.3, far = 400) {
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
  const f = unit(sub(look, eye)), r = unit(cross(f, [0, 0, 1])), u = cross(r, f), k = 1 / Math.tan((fov * Math.PI) / 360);
  const row = (v, by, slide) => [...v.map((c, i) => c * by + f[i] * slide), -(dot(v, eye) * by + dot(f, eye) * slide)];
  const w = row(f, 1, 0), A = (far + near) / (far - near), B = (-2 * far * near) / (far - near);
  const rows = [row(r, k / aspect, shift[0]), row(u, k, shift[1]), [w[0] * A, w[1] * A, w[2] * A, w[3] * A + B], w];
  return new Float32Array([0, 1, 2, 3].flatMap((c) => rows.map((q) => q[c])));
}

/** Soil as dots along each furrow. Every dot also knows its place in the season chart. */
async function soil(fine) {
  const out = [], step = fine ? 0.115 : 0.18, GAP = 0.8, ACROSS = 5;
  const add = (x, y, k, far) => {
    const turn = (k / ACROSS) * Math.PI * 2;
    out.push(x, y, 0.13 * Math.cos(turn), far ? -(0.5 + 0.4 * Math.sin(turn + 0.7)) : 0.55 + 0.4 * Math.sin(turn + 0.7));
  };
  for (let row = -75; row <= 75; row++) for (let k = 0; k < ACROSS; k++) {
    if (!k && row % 6 === 0) await rest();
    const x = (row + k / ACROSS) * GAP, inside = Math.abs(x) < 14;
    for (let y = inside ? 0.1 : -6 + noise(row, k) * 0.4; y < 190; ) {
      const d = Math.max(0, y - (inside ? 40 : 0)), near = inside && y < 40;
      if (Math.abs(x) < 5 + (y + 7) * 0.95 && !(d > 25 && k % 2) && !(d > 70 && k)) add(x, y + noise(row * 7 + k, y) * 0.05, k, !near);
      y += near ? step : step * 1.5 + d * 0.028;
    }
    if (inside) for (let y = -6; y < 0; y += step * 0.8) add(x, y, k, true);
  }
  const n = out.length / 4, days = new Float32Array(n * 4), special = { [SOWN]: 0, [RAIN]: 1, [SPRAY]: 2, [NOW]: 3 };
  let i = 0;
  await rest();
  const place = (day, x, y) => { days.set([(day - 1) % COLS, Math.floor((day - 1) / COLS), x, y], i * 4); i++; };
  const order = Float32Array.from({ length: n }, (_, j) => noise(j, 3)), pick = [...order.keys()].sort((a, b) => order[a] - order[b]);
  await rest();
  const per = Math.floor(Math.min(n * 0.8, 26000) / (COLS * ROWS + 4 * 9));
  for (let day = 1; day <= COLS * ROWS; day++) {
    if (day % 30 === 0) await rest();
    const kind = special[day], many = kind === undefined ? per : per * 10;
    for (let j = 0; j < many && i < n; j++) {
      const a = j * 2.39996, r = Math.sqrt((j + 0.5) / many);
      let x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (kind === undefined) { x *= day > NOW ? 0.09 : 0.13; y *= day > NOW ? 0.09 : 0.13; }
      else if (kind === 0) { x *= 0.38; y *= 0.38; }
      else if (kind === 1 || (kind === 2 && j % 3 === 0)) { const s = (0.32 + 0.06 * r) / r; x *= s; y *= s; }
      else if (kind === 2) { x = -Math.abs(x) * 0.36; y *= 0.36; }
      else { const s = j % 2 ? (0.4 + 0.05 * r) / r : 0.17; x *= s; y *= s; }
      place(day, x, y);
    }
  }
  while (i < n) place(-1000, 0, 0);
  await rest();
  const shuffled = new Float32Array(n * 4);
  pick.forEach((to, from) => shuffled.set(days.subarray(from * 4, from * 4 + 4), to * 4));
  return { n, where: new Float32Array(out), days: shuffled };
}

/** Paddy, cotton and tomato, as short strokes standing in their plots. */
function crops([paddy, cotton, tomato], scale) {
  const out = [], line = (...p) => out.push(...p.map((v) => Math.round(v * scale)));
  const over = ([x0, x1, y0, y1], gap, each) => { for (let x = x0 + gap * 0.7; x < x1 - 0.3; x += gap) for (let y = y0 + gap * 0.7; y < y1 - 0.3; y += gap) each(x, y, noise(x * 3, y * 7)); };
  over(paddy, 0.8, (x, y, q) => { for (let k = 0; k < 4; k++) {
    const a = k * 1.7 + q * 6, h = 0.62 + 0.3 * noise(q * 90, k), s = 0.1 + 0.16 * noise(k, q * 50), c = Math.cos(a) * s, d = Math.sin(a) * s;
    line(x, y, 0, x + c * 0.5, y + d * 0.5, h * 0.75, x + c * 0.5, y + d * 0.5, h * 0.75, x + c * 2, y + d * 2, h);
  } });
  over(cotton, 1.25, (x, y, q) => { line(x, y, 0, x, y, 0.95); for (let k = 0; k < 5; k++) {
    const a = k * 2.4 + q * 6, z = 0.35 + k * 0.13, c = Math.cos(a) * 0.36, d = Math.sin(a) * 0.36, b = 0.075;
    line(x, y, z, x + c, y + d, z + 0.16);
    for (let j = 0; j < 5; j++) { const p = (j * Math.PI * 2) / 5, e = ((j + 1) * Math.PI * 2) / 5; line(x + c + Math.cos(p) * b, y + d, z + 0.22 + Math.sin(p) * b, x + c + Math.cos(e) * b, y + d, z + 0.22 + Math.sin(e) * b); }
  } });
  over(tomato, 1.35, (x, y, q) => { line(x, y, 0, x, y, 1.35); for (let k = 0; k < 6; k++) {
    const a = k * 2.1 + q * 6, z = 0.25 + k * 0.17, c = Math.cos(a) * 0.32, d = Math.sin(a) * 0.32;
    line(x, y, z, x + c, y + d, z + 0.1, x + c, y + d, z + 0.1, x + c * 1.5, y + d * 1.5, z - 0.08);
  } });
  return new Int16Array(out);
}

const HEAD = '#version 300 es\nprecision highp float;\n';
const INK = `uniform vec2 uSize, uLeft; const vec3 PAPER = vec3(${PAPER});
vec3 fade(vec3 c) { return mix(PAPER, c, smoothstep(uLeft.x, uLeft.y, gl_FragCoord.x / uSize.x)); }\n`;
const FACE = [`${HEAD}layout(location=0) in vec3 aAt; uniform mat4 uView; uniform float uScale; out vec3 vAt;
void main() { vAt = aAt * uScale; gl_Position = uView * vec4(vAt, 1.); }`, `${HEAD}${INK}in vec3 vAt; uniform float uTone; out vec4 o;
void main() { vec3 n = normalize(cross(dFdx(vAt), dFdy(vAt))); float lit = .5 + .5 * dot(n, normalize(vec3(-.45, -.55, .8)));
o = vec4(fade(mix(PAPER, mix(vec3(.74, .86, .73), vec3(.955, .976, .945), smoothstep(.15, .95, lit)), uTone)), 1.); }`];
const LINE = [`${HEAD}layout(location=0) in vec3 aFrom; layout(location=1) in vec3 aTo; uniform mat4 uView; uniform float uScale, uTone, uWide; uniform vec2 uSize; out float vSide;
void main() { vec4 a = uView * vec4(aFrom * uScale, 1.), b = uView * vec4(mix(aFrom, aTo, min(1., uTone * 1.6)) * uScale, 1.);
if (a.w < .3 && b.w < .3) { gl_Position = vec4(2., 2., 2., 1.); return; }
if (a.w < .3) a = mix(a, b, (.3 - a.w) / (b.w - a.w)); else if (b.w < .3) b = mix(b, a, (.3 - b.w) / (a.w - b.w));
vec2 along = (b.xy / b.w - a.xy / a.w) * uSize; along = length(along) > 1e-4 ? normalize(along) : vec2(1., 0.);
vSide = float(gl_VertexID & 1) * 2. - 1.; vec4 p = gl_VertexID < 2 ? a : b;
p.xy += vec2(-along.y, along.x) * vSide * (uWide + 1.) / uSize * p.w; p.z -= .6 * (.02 + .002 * p.w) / p.w; gl_Position = p; }`, `${HEAD}${INK}in float vSide; uniform float uTone, uWide; uniform vec3 uInk; out vec4 o;
void main() { float edge = clamp((1. - abs(vSide)) * (uWide + 1.) * .5, 0., 1.); o = vec4(fade(uInk), edge * uTone * smoothstep(uLeft.x, uLeft.y, gl_FragCoord.x / uSize.x)); }`];
const DOT = [`${HEAD}layout(location=0) in vec4 aAt; layout(location=1) in vec4 aDay; uniform mat4 uView; uniform float uScatter, uWide, uRatio; uniform vec4 uChart; uniform vec2 uSize; out float vInk;
void main() { float id = fract(sin(float(gl_VertexID) * 12.9898) * 43758.5453), m = smoothstep(id * .45, id * .45 + .55, uScatter);
vec4 p = uView * vec4(aAt.xyz, 1.); float shade = abs(aAt.w), out_ = step(aAt.w, 0.);
float size = clamp(52. / max(p.w, .1), 1.05, 4.6), ink = (.34 + .6 * shade) * (1. - .55 * smoothstep(20., 120., p.w)) * (1. - out_ * uWide);
if (m > 0.) { bool used = aDay.x >= 0.; float day = aDay.y * ${COLS}. + aDay.x + 1.;
vec2 cell = uChart.zw / vec2(${COLS}., ${ROWS}.), at = uChart.xy + (aDay.xy + .5) * cell + aDay.zw * min(cell.x, cell.y);
vec2 to = vec2(at.x * uRatio / uSize.x * 2. - 1., 1. - at.y * uRatio / uSize.y * 2.);
vec2 from = p.w > .3 ? p.xy / p.w : vec2(p.x < 0. ? -1.3 : 1.3, -1.3);
vec2 now = mix(from, used ? to : from, m) + vec2(sin(id * 40.), cos(id * 57.)) * .16 * sin(m * 3.14159);
float w = mix(max(p.w, .3), 1., m); p = vec4(now * w, mix(p.z / max(p.w, .3), -.9, m) * w, w);
size = mix(size, 1.7, m); ink = mix(ink, used ? (day > ${NOW}. ? .3 : .85) : 0., m); }
vInk = ink; gl_PointSize = size * uRatio; gl_Position = ink < .02 ? vec4(2., 2., 2., 1.) : p; }`, `${HEAD}${INK}in float vInk; uniform vec3 uInk; out vec4 o;
void main() { float d = length(gl_PointCoord - .5); o = vec4(uInk, vInk * smoothstep(.5, .34, d) * smoothstep(uLeft.x, uLeft.y, gl_FragCoord.x / uSize.x)); }`];

/** Lets the page answer taps and scrolling between two pieces of work. */
const rest = () => new Promise((go) => setTimeout(go));

// The still picture shows first. The scene is built after the page has loaded, in short pieces, so nothing freezes meanwhile.
async function start() {
  root.classList.add('scene-on');
  if (document.readyState !== 'complete') await new Promise((go) => addEventListener('load', go, { once: true }));
  await rest();
  const canvas = Object.assign(document.createElement('canvas'), { className: 'scene' });
  canvas.setAttribute('aria-hidden', 'true');
  const forced = new URLSearchParams(location.search).get('scene') === 'on';
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: devicePixelRatio < 2, failIfMajorPerformanceCaveat: !forced });
  if (!gl) return root.classList.remove('scene-on');
  await rest();

  const build = ([vs, fs]) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    return p;
  };
  const check = (p) => {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join('\n') + gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const buffer = (data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  // Asking whether a program is ready makes the page wait for it, so ask only once the graphics chip says it is done.
  // Chrome only keeps track of that if the extension is on before the programs are linked.
  const later = gl.getExtension('KHR_parallel_shader_compile'), built = [FACE, LINE, DOT].map(build);
  await rest();
  const dots = await soil(innerWidth > 900);
  await rest();
  while (later && !gl.isContextLost() && !built.every((p) => gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR))) await new Promise((go) => setTimeout(go, 16));
  const [face, line, dot] = built.map(check);
  const dotAt = buffer(dots.where), dotDay = buffer(dots.days);
  let farm = null, views = [], stops = [], chart = [0, 0, 1, 1], ratio = 1, quality = 1, seen = scrollY, last = 0, slow = 0, asked = 0;

  /** Every view is one flat list of numbers, so moving between two is one loop. */
  const view = ({ eye, look, fov = 36, shift, scatter = 0, left = [-1, -0.5], wide = 0, show }) => [...eye, ...look, fov, ...shift, scatter, ...left, wide, ...show];
  function measure() {
    const w = canvas.clientWidth, h = canvas.clientHeight, stacked = innerWidth <= 900;
    ratio = Math.min(devicePixelRatio, 2) * quality;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    const text = document.querySelector('.hero-text').getBoundingClientRect(), horizon = 1 - (2 * (text.bottom + scrollY + 26)) / h;
    const side = stacked ? 0 : 0.42, left = stacked ? [-1, -0.5] : [0.4, 0.58], only = (i) => Array.from({ length: 6 }, (_, k) => (k === i ? 1 : 0));
    chart = stacked ? [w * 0.07, h * 0.25, w * 0.86, Math.min(h * 0.6, w * 0.9)] : [w * 0.55, h * 0.2, w * 0.39, Math.min(h * 0.66, w * 0.36)];
    const back = Math.min(1.8, Math.max(1, (0.8 * h) / w + 0.05)); // a narrow screen stands further away
    views = [
      view({ eye: [0.4, -6.5, 1.75], look: [0.4, 10, 1.75], fov: 42, shift: [0.4, horizon], show: [...only(-1), stacked ? 0 : 0.75, 0] }),
      view({ eye: [0.4, -4, 2.2], look: [0.4, 10, 1.9], fov: 42, shift: [side, 0.1], scatter: 1, left, show: [...only(-1), 0, 0] }),
      ...farm.stops.map((y, i) => view({ eye: [-0.9 * back, y - 5.9 * back, 2.35], look: [1.6, y, 1.12], shift: [side, stacked ? -0.06 : -0.02], left, show: [...only(i), 0.6, 0.5] })),
      view({ eye: [47 * back, -43 * back, 54 * back], look: [0, 19, 0], fov: stacked ? 37 : 34, shift: [stacked ? 0 : 0.43, stacked ? -0.05 : -0.02], left: stacked ? left : [0.4, 0.52], wide: 1, show: [1, 1, 1, 1, 1, 1, 1, 1] }),
    ];
    const gap = stacked ? innerHeight * 0.78 : 0;
    stops = [0, ...[...document.querySelectorAll('[data-view]')].map((el) => { const r = el.getBoundingClientRect(); return scrollY + (gap ? r.bottom - gap / 2 : (r.top + r.bottom) / 2) - innerHeight / 2; })];
    ask();
  }

  function draw(y) {
    const [a, b, t] = between(stops, y), v = views[a].map((n, i) => mix(n, views[b][i], i === 10 || i === 11 ? Math.min(1, t * 4) : t)); // the text side clears first
    const [ex, ey, ez, lx, ly, lz, fov, sx, sy, scatter, l0, l1, wide, ...show] = v;
    const m = camera({ eye: [ex, ey, ez], look: [lx, ly, lz], fov, shift: [sx, sy] }, canvas.width / canvas.height);
    const use = ({ p, u }) => { gl.useProgram(p); gl.uniformMatrix4fv(u.uView, false, m); gl.uniform2f(u.uSize, canvas.width, canvas.height); gl.uniform2f(u.uLeft, l0, l1); gl.uniform1f(u.uScale, 1 / farm.scale); return u; };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...PAPER, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.enableVertexAttribArray(0);

    let u = use(face), from = 0;
    gl.disableVertexAttribArray(1); gl.vertexAttribDivisor(0, 0); gl.vertexAttribDivisor(1, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, farm.faceAt); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 0, 0);
    farm.faces.forEach((n, i) => { if (show[i] > 0.01) { gl.uniform1f(u.uTone, show[i]); gl.drawArrays(gl.TRIANGLES, from * 3, n * 3); } from += n; });

    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    u = use(line); gl.enableVertexAttribArray(1); gl.vertexAttribDivisor(0, 1); gl.vertexAttribDivisor(1, 1); gl.uniform3f(u.uInk, 0.086, 0.42, 0.2);
    const strokes = (buf, start, n, tone, thick) => {
      if (tone <= 0.01) return;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 12, start * 12); gl.vertexAttribPointer(1, 3, gl.SHORT, false, 12, start * 12 + 6);
      gl.uniform1f(u.uTone, tone); gl.uniform1f(u.uWide, thick * ratio); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
    };
    from = 0;
    farm.lines.forEach((n, i) => { strokes(farm.lineAt, from, n, show[i], i < 6 ? mix(1.7, 1.1, wide) : 1.05); from += n; });
    strokes(farm.cropAt, 0, farm.crops, show[7] * 0.8, 0.95);

    u = use(dot); gl.vertexAttribDivisor(0, 0); gl.vertexAttribDivisor(1, 0);
    gl.uniform1f(u.uScatter, scatter); gl.uniform1f(u.uWide, wide); gl.uniform1f(u.uRatio, ratio); gl.uniform4f(u.uChart, ...chart); gl.uniform3f(u.uInk, 0.1, 0.45, 0.22);
    gl.bindBuffer(gl.ARRAY_BUFFER, dotAt); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, dotDay); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.POINTS, 0, dots.n);
    gl.depthMask(true);
  }

  // Draws only while the page is moving. A slow device gets a smaller picture instead of a jerky one.
  function frame(now) {
    asked = 0;
    const gone = Math.min(100, now - last); last = now;
    if (gone < 100) slow = gone > 30 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 14 && quality > 0.5) { quality *= 0.75; slow = 0; measure(); }
    const off = scrollY - seen;
    seen = Math.abs(off) < 0.4 || Math.abs(off) > innerHeight * 3 ? scrollY : seen + off * (1 - Math.exp(-gone / 110));
    if (seen < stops.at(-1) + innerHeight * 1.5) draw(seen);
    if (seen !== scrollY) ask();
  }
  function ask() { if (!asked && farm) asked = requestAnimationFrame(frame); }
  function stop() { root.classList.remove('scene-on'); farm = null; canvas.remove(); }

  story.prepend(canvas);
  canvas.addEventListener('webglcontextlost', stop);
  try {
    const file = await fetch('/img/farm.bin');
    if (!file.ok) throw new Error(`farm.bin: ${file.status}`);
    const raw = await file.arrayBuffer();
    const long = new DataView(raw).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, long)));
    const total = head.faces.reduce((a, b) => a + b) * 9, plants = crops(head.plots, head.scale);
    await rest();
    farm = { ...head, faceAt: buffer(new Int16Array(raw, 4 + long, total)), lineAt: buffer(new Int16Array(raw, 4 + long + total * 2)), cropAt: buffer(plants), crops: plants.length / 6 };
    new ResizeObserver(measure).observe(story);
    addEventListener('resize', measure);
    addEventListener('scroll', ask, { passive: true });
    measure();
    requestAnimationFrame(() => canvas.classList.add('ready'));
  } catch (e) { console.warn('Furrow scene is off:', e.message); stop(); }
}

if (story && wanted({ search: location.search, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, saveData: navigator.connection?.saveData, memory: navigator.deviceMemory })) {
  start().catch((e) => { console.warn('Furrow scene is off:', e.message); root.classList.remove('scene-on'); document.querySelector('.scene')?.remove(); });
}
