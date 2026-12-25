// Makes the music and sound effects for a film and joins them to it:  node art/film/sound.mjs main
// Every note is made here with arithmetic, so there is no recording to license. launch.mjs and make.mjs run this at the end by themselves.
// The music follows the shots in films.mjs: each shot is a whole number of beats, so every cut lands on a beat.
// Button sounds come from cues.json. Add --wav to keep the sound as a file next to the film parts. Needs ffmpeg.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { films, length } from './films.mjs';

const SR = 48000, // a film can set its own beat in films.mjs; this is the slow one
  BEAT = 0.75, TAU = Math.PI * 2;

// Notes are MIDI numbers (62 is the D above middle C). A chord is [bass, ...notes].
const D = [38, 62, 66, 69], A = [45, 61, 64, 69], G = [43, 62, 67, 71], Bm = [47, 62, 66, 71], Em = [40, 64, 67, 71], FSm = [42, 61, 66, 69];
const CHORDS = { home: [D, Bm, G, A], worry: [Bm, G, Em, FSm], rest: [G, D, Em, D] };

// How each kind of shot sounds. pad, bass, drum and shake are loudness; run is plucked notes per beat; pluck is their loudness.
export const MOODS = {
  open: { chords: 'home', pad: 0.5, run: 0, pluck: 0, bass: 0.4, drum: 0, shake: 0 },
  story: { chords: 'home', pad: 0.6, run: 1, pluck: 0.5, bass: 0.6, drum: 0, shake: 0.3 },
  doubt: { chords: 'worry', pad: 0.8, run: 0.5, pluck: 0.4, bass: 0.7, drum: 0, shake: 0 },
  build: { chords: 'home', pad: 0.6, run: 2, pluck: 0.5, bass: 0.7, drum: 0.6, shake: 0.4 },
  check: { chords: 'home', pad: 0.6, run: 2, pluck: 0.5, bass: 0.8, drum: 0.8, shake: 0.6 },
  app: { chords: 'home', pad: 0.45, run: 2, pluck: 0.55, bass: 0.7, drum: 0.7, shake: 0.6 },
  firm: { chords: 'worry', pad: 0.6, run: 1, pluck: 0.5, bass: 0.9, drum: 0.9, shake: 0.3 },
  stop: { chords: 'worry', pad: 0.5, run: 1, pluck: 0.4, bass: 0.6, drum: 0, shake: 0 },
  hush: { chords: 'rest', pad: 0.7, run: 0.5, pluck: 0.5, bass: 0.4, drum: 0, shake: 0 },
  close: { chords: 'rest', pad: 0.8, run: 0, pluck: 0, bass: 0.6, drum: 0, shake: 0 },
  // For the launch films. dark: a low pulse. dawn: the tune arrives. cut: the music stops dead at the last button. quiet: nothing but what the cut leaves behind. wide: everything at once.
  dark: { chords: 'worry', pad: 0.7, run: 1, pluck: 0.3, bass: 1, drum: 0.5, shake: 0 },
  dawn: { chords: 'home', pad: 0.9, run: 2, pluck: 0.5, bass: 0.8, drum: 0, shake: 0.3 },
  cut: { chords: 'worry', pad: 0.6, run: 2, pluck: 0.5, bass: 0.9, drum: 0.9, shake: 0.4 },
  quiet: { chords: 'worry', pad: 0, run: 0, pluck: 0, bass: 0, drum: 0, shake: 0 },
  wide: { chords: 'home', pad: 1, run: 2, pluck: 0.7, bass: 1, drum: 1, shake: 0.7, tune: true },
};
// Several app shots in a row would wear thin, so each takes the next of these: a breather, the beat, the beat with a tune on top, a slower turn.
const TURNS = [{ drum: 0, shake: 0.4 }, {}, { tune: true }, { drum: 0.5, shake: 0, run: 1 }];
const moodOf = (shot, first) => shot.sound ?? (shot.big ? (first ? 'open' : 'close') : shot.count ? 'check' : shot.act || shot.app ? 'app' : 'story');

// One turn of a wave, worked out once and then looked up, which is several times faster.
const turnOf = (wave) => Float64Array.from({ length: 8193 }, (_, i) => wave(i / 8192 * TAU));
const look = (table, x) => { const p = x / TAU, q = (p - Math.floor(p)) * 8192, i = q | 0; return table[i] + (table[i + 1] - table[i]) * (q - i); };
const SINE = turnOf(Math.sin), sin = (x) => look(SINE, x);
const SOFT = [-1, 1].map((side) => turnOf((x) => [1, 2, 3, 4, 5].reduce((v, h) => v + Math.sin(h * (x + side)) / h ** 1.9, 0)));

export function compose(name, cues) {
  const film = films[name], fast = film.launch, shots = film.parts.flat(), total = Math.round(length(film) * SR);
  const dry = [new Float32Array(total), new Float32Array(total)], wet = [new Float32Array(total), new Float32Array(total)];
  let seed = 7;
  const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
  const hz = (note) => 440 * 2 ** ((note - 69) / 12);

  /** Adds secs of sound at a time. pan goes from -1 (left) to 1 (right), echo is how much of it the room gives back. */
  function add(at, secs, pan, echo, wave) {
    const from = Math.round(at * SR), left = Math.cos((pan + 1) * Math.PI / 4), right = Math.sin((pan + 1) * Math.PI / 4);
    for (let i = 0, n = Math.round(secs * SR); i < n; i++) {
      const j = from + i;
      if (j < 0) continue;
      if (j >= total) break;
      const v = wave(i / SR, i / n);
      dry[0][j] += v * left; dry[1][j] += v * right; wet[0][j] += v * left * echo; wet[1][j] += v * right * echo;
    }
  }
  const strings = new Map();
  const string = (at, note, loud, pan = 0) => {
    if (!strings.has(note)) strings.set(note, Float32Array.from({ length: 1.8 * SR }, (_, i) => { const t = i / SR, w = TAU * hz(note); let v = 0; for (let h = 1; h < 7; h++) v += sin(w * h * t) * Math.exp(-t * (2 + h)) / h ** 1.05; return v * 0.16 * Math.min(1, t / 0.004) * (1 - t / 1.8); }));
    const kept = strings.get(note);
    add(at, 1.8, pan, 0.5, (t) => kept[Math.round(t * SR)] * loud);
  };
  const bell = (at, note, loud, pan = 0) => { const w = TAU * hz(note); add(at, 2.2, pan, 0.8, (t, p) => (sin(w * t) * Math.exp(-t * 2.6) + 0.3 * sin(w * 2 * t) * Math.exp(-t * 5) + 0.12 * sin(w * 5.4 * t) * Math.exp(-t * 22)) * loud * 0.2 * Math.min(1, t / 0.003) * (1 - p)); };
  const pad = (at, secs, note, loud) => { for (const side of [-1, 1]) { const soft = SOFT[side < 0 ? 0 : 1], w = TAU * hz(note) * (1 + side * 0.0018), long = secs + 0.9; add(at - 0.1, long, side * 0.7, 0.6, (t) => look(soft, w * t) * loud * 0.035 * Math.min(1, t / 0.5) * Math.min(1, (long - t) / 0.9) * (1 + 0.12 * sin(TAU * 0.23 * t))); } };
  const bass = (at, secs, note, loud) => { const w = TAU * hz(note); add(at, secs, 0, 0.05, (t, p) => (sin(w * t) + 0.5 * sin(w * 2 * t) + 0.25 * sin(w * 3 * t) + 0.1 * sin(w * 4 * t)) * loud * 0.11 * Math.min(1, t / 0.012) * Math.exp(-t * 0.9) * Math.min(1, (1 - p) * 8)); };
  const drum = (at, loud) => add(at, 0.4, 0, 0.15, (t, p) => sin(TAU * (52 * t + 2.6 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 11) * loud * 0.32 * (1 - p));
  const shake = (at, loud, pan) => { let last = 0; add(at, 0.07, pan, 0.2, (t, p) => { const x = noise(), v = x - last; last = x; return v * loud * 0.06 * Math.min(1, t / 0.012) * (1 - p) ** 2; }); };
  const tap = (at) => add(at, 0.09, 0.25, 0.25, (t, p) => (sin(TAU * 1250 * t) * Math.exp(-t * 90) * 0.5 + sin(TAU * 310 * t) * Math.exp(-t * 55)) * 0.3 * (1 - p));
  const type = (at, long = 0.2) => { for (let k = 0; k < long; k += 0.075) add(at + k, 0.03, 0.25, 0.15, (t, p) => (sin(TAU * 2100 * t) * 0.6 + noise() * 0.4) * Math.exp(-t * 160) * 0.13 * (1 - p)); };
  /** Air moving, loudest on the cut. */
  const sweep = (at) => { let low = 0, band = 0; add(at - 0.45, 0.8, 0, 0.4, (t, p) => { const f = 0.03 + 0.09 * p; low += f * band; band += f * (noise() - low - 0.9 * band); return band * 0.16 * (p < 0.56 ? (p / 0.56) ** 2 : ((1 - p) / 0.44) ** 1.5); }); };
  const rain = (at, secs) => {
    for (const pan of [-0.8, 0.8]) { let low = 0; add(at - 0.3, secs + 0.6, pan, 0.2, (t) => { const x = noise(); low += 0.35 * (x - low); return (x - low) * 0.028 * Math.min(1, t / 0.6, (secs + 0.6 - t) / 0.6); }); }
    for (let k = 0; k < secs * 9; k++) { const f = 1400 + 900 * noise(); add(at + (noise() + 1) / 2 * secs, 0.05, noise() * 0.9, 0.5, (t, p) => sin(TAU * f * t * (1 + t * 3)) * Math.exp(-t * 90) * 0.05 * (1 - p)); }
  };
  const clap = (at, loud) => { let low = 0; add(at, 0.16, 0.1, 0.5, (t, p) => { const x = noise(); low += 0.25 * (x - low); return (x - low) * Math.exp(-t * 34) * (t < 0.02 ? 0.6 + 0.4 * sin(TAU * 90 * t) : 1) * loud * 0.09 * (1 - p); }); };
  /** A deep thud that rings on, for a cut that matters. */
  const hit = (at) => { let low = 0; add(at, 1.8, 0, 0.5, (t, p) => { low += 0.05 * (noise() - low); return (sin(TAU * (36 * t + 3.4 * (1 - Math.exp(-t * 16)))) * Math.exp(-t * 2.8) * 0.5 + low * Math.exp(-t * 9) * 0.9) * (1 - p); }); };
  /** Air and a note that climb until the next cut. */
  const rise = (at, secs) => { let low = 0, band = 0; add(at, secs, 0, 0.5, (t, p) => { const f = 0.02 + 0.22 * p * p; low += f * band; band += f * (noise() - low - 0.7 * band); return (band * 0.13 + sin(TAU * (146.8 * t + 146.8 * t * p * 0.5)) * 0.05) * p ** 2.2 * Math.min(1, (1 - p) * 60); }); };
  /** The four notes that open and close every film. */
  const tune = (at, beat, last) => [[0, 69], [0.5, 74], [1, 78], [2, last]].forEach(([b, note]) => { bell(at + b * beat, note, 0.7); string(at + b * beat, note - 12, 0.5); });

  let at = 0, bar = 0, checks = 0, turn = 0;
  shots.forEach((shot, n) => {
    const mood = moodOf(shot, n === 0), m = { ...MOODS[mood], ...(mood === 'app' ? TURNS[turn++ % 4] : {}) }, beats = Math.max(2, Math.round(shot.secs / (film.beat ?? BEAT))), beat = shot.secs / beats, end = at + shot.secs;
    if (!MOODS[mood]) throw new Error(`No mood called ${mood}. There are: ${Object.keys(MOODS).join(', ')}`);
    // On a "stop" shot the music ends at the last button, two low notes answer it, and a quiet chord fills the rest.
    const halt = mood === 'stop' || mood === 'cut' ? cues.filter((c) => c.at > at && c.at < end).at(-1)?.at : undefined, until = halt ?? end;
    for (let b = 0; b < beats; b += 4) {
      const start = at + b * beat, secs = Math.min(4 * beat, until - start), chord = mood === 'close' ? (end - start > 5 * beat ? G : D) : CHORDS[m.chords][bar++ % 4];
      if (secs <= 0.05) break;
      chord.slice(1).forEach((note) => pad(start, secs, note, m.pad));
      for (let k = 0; k < 4 && k * beat < secs - 0.05; k += 2) bass(start + k * beat, Math.min(2 * beat, secs - k * beat), chord[0], m.bass);
      const notes = [...chord.slice(1), ...chord.slice(1).map((x) => x + 12)], order = [0, 2, 1, 3, 2, 4, 3, 5];
      if (m.run) for (let k = 0; k / m.run * beat < secs - 0.05; k++) string(start + k / m.run * beat, notes[order[k % 8]], m.pluck * (k % 2 ? 0.75 : 1), k % 2 ? 0.4 : -0.4);
      for (let k = 0; k * beat / 2 < secs - 0.05; k++) {
        // A fast film gets a drum on every beat and a clap on every second one, counted from the start of the film, so short shots do not trip it up.
        if (fast && m.drum && k % 2 === 0) { drum(start + k * beat / 2, m.drum * 0.85); if (m.drum > 0.5 && Math.round((start + k * beat / 2) / beat) % 2) clap(start + k * beat / 2, m.drum); }
        if (!fast && m.drum && (k % 4 === 0 || k % 8 === 7)) drum(start + k * beat / 2, m.drum * (k % 8 === 7 ? 0.5 : 1));
        if (m.shake) shake(start + k * beat / 2, m.shake * (k % 2 ? 1 : 0.55), k % 2 ? 0.5 : -0.3);
      }
    }
    if (m.tune) for (let b = 0; b + 2 < beats; b += 4) [[0.5, 81], [1.5, 78], [2, 76]].forEach(([k, note]) => bell(at + (b + k) * beat, note - (b % 8 ? 2 : 0), 0.45, 0.3));
    if (mood === 'open') tune(at, beat, 76);
    if (mood === 'dawn') tune(at + beat, beat, 76);
    if (shot.hit) hit(at);
    if (shot.rise) rise(end - Math.min(2, shot.secs), Math.min(2, shot.secs));
    if (mood === 'close') tune(at + beat, beat, 74);
    if (shot.count) { const note = [74, 76, 78, 81, 83, 86][checks++ % 6]; bell(at + 0.05, note, 0.8, 0.2); bell(at + 0.17, note + 12, 0.35, 0.2); }
    if (shot.noise === 'rain') rain(at, shot.secs);
    if (halt && mood === 'cut') { string(halt + 0.05, 45, 1.8); bass(halt + 0.05, 1.2, 33, 1.2); }
    if (halt && mood === 'stop') { string(halt + 0.12, 50, 1.6); bass(halt + 0.12, 0.5, 38, 1.2); string(halt + 0.5, 45, 1.8); bass(halt + 0.5, 2.2, 33, 1.3); for (let from = halt + 2.4, k = 0; from < end - 0.5; from += 3, k++) CHORDS.rest[k % 4].slice(1).forEach((note) => pad(from, Math.min(3, end - from), note, 0.7)); }
    if (n && Boolean(shot.act ?? shot.app) !== Boolean(shots[n - 1].act ?? shots[n - 1].app) && !shot.hit) sweep(at);
    at = end;
  });
  for (const cue of cues) cue.kind === 'type' ? type(cue.at, cue.long) : tap(cue.at);

  // The room: eight delay lines per side, then the last second and a half fades out.
  const fade = 1.5 * SR;
  for (const side of [0, 1]) {
    const lines = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116].map((d) => ({ buf: new Float32Array(Math.round(d * SR / 44100) + side * 23), i: 0, low: 0 }));
    for (let i = 0; i < total; i++) {
      let out = 0;
      for (const l of lines) { const v = l.buf[l.i]; out += v; l.low += 0.6 * (v - l.low); l.buf[l.i] = wet[side][i] * 0.12 + l.low * 0.82; l.i = (l.i + 1) % l.buf.length; }
      dry[side][i] = (dry[side][i] + out * 0.35) * Math.min(1, (total - i) / fade);
    }
  }
  return dry;
}

function wav([left, right]) {
  const data = Buffer.alloc(44 + left.length * 8);
  data.write('RIFF', 0); data.writeUInt32LE(36 + left.length * 8, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16);
  data.writeUInt16LE(3, 20); data.writeUInt16LE(2, 22); data.writeUInt32LE(SR, 24); data.writeUInt32LE(SR * 8, 28); data.writeUInt16LE(8, 32); data.writeUInt16LE(32, 34);
  data.write('data', 36); data.writeUInt32LE(left.length * 8, 40);
  for (let i = 0; i < left.length; i++) { data.writeFloatLE(left[i], 44 + i * 8); data.writeFloatLE(right[i], 48 + i * 8); }
  return data;
}

const ffmpeg = (...args) => { const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...args], { encoding: 'utf8' }); if (r.status !== 0) throw new Error(r.error?.message ?? r.stderr.slice(-600)); return r.stderr; };
export const loudness = (file) => { const text = ffmpeg('-i', file, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-').split('Summary:').at(-1); return { lufs: Number(text.match(/I:\s+(-?[\d.]+) LUFS/)[1]), peak: Number(text.match(/Peak:\s+(-?[\d.]+) dBFS/)[1]) }; };

export function addSound(name, keep = false) {
  const film = films[name], site = film.file.startsWith('site/'), tmp = `art/film/.tmp/${name}`, raw = `${tmp}/sound.wav`, joined = `${tmp}/joined.mp4`;
  mkdirSync(tmp, { recursive: true });
  writeFileSync(raw, wav(compose(name, JSON.parse(readFileSync('art/film/cues.json', 'utf8'))[name])));
  // Social feeds play louder than web pages, so the phone cut is louder. The limiter leaves room above the peaks, because AAC adds a little.
  const gain = (site ? -17 : -14) - loudness(raw).lufs;
  ffmpeg('-y', '-i', film.file, '-i', raw, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.7:level=false`, '-c:a', 'aac', '-b:a', site ? '96k' : '160k', '-movflags', '+faststart', joined);
  renameSync(joined, film.file);
  if (!keep) rmSync(raw);
  return loudness(film.file);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const name = process.argv[2];
  if (!films[name]) throw new Error(`Which film? ${Object.keys(films).join(', ')}`);
  const { lufs, peak } = addSound(name, process.argv.includes('--wav'));
  console.log(`${name}: sound added, ${lufs} LUFS, peak ${peak} dB`);
}
