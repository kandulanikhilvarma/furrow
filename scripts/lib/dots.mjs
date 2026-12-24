// Dot drawings made at build time. They are also the still pictures for phones and reduced motion.
const r = (n) => Math.round(n * 10) / 10;
const noise = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const svg = (w, h, groups, color, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke="${color}" stroke-linecap="round" ${extra}>${groups.map((g) => `<path stroke-width="${g.size}" opacity="${g.opacity}" d="${g.points.map(([x, y]) => `M${r(x)} ${r(y)}h0`).join('')}"/>`).join('')}</svg>\n`;

/** A ploughed field seen from its edge: ridges run to one point on the horizon, one side lit and one in shade. */
export function field({ w = 1440, h = 520, eye = 0.7, horizon = 0.02, color = '#1f7a3d' } = {}) {
  const groups = new Map(), ACROSS = 6;
  const add = (size, opacity, point) => { const key = `${size}/${opacity}`; if (!groups.has(key)) groups.set(key, { size, opacity, points: [] }); groups.get(key).points.push(point); };
  for (let row = -34; row <= 34; row++) for (let k = 0; k < ACROSS; k++) {
    const turn = (k / ACROSS) * Math.PI * 2, height = 0.3 * Math.cos(turn), shade = 0.5 - 0.5 * Math.sin(turn - 0.7);
    const dx = (row + k / ACROSS) * 300, dy = (1 - height) * 430, length = Math.hypot(dx, dy);
    // t is 1 at the viewer and 0 at the horizon. Dots sit at even gaps along the furrow, so each one reads as a line.
    for (let t = 0.03 + noise(row, k) * 0.004; t < 1.4; t += (4 + 13 * t) / length) {
      const x = w * eye + dx * t, y = h * horizon + dy * t;
      if (x < -4 || x > w + 4 || y > h + 4) break;
      if ((t < 0.2 && k % 2) || (t < 0.09 && k)) continue;
      add(r(1 + t * 2.6 * (0.5 + shade * 0.5)), Math.round((0.3 + Math.min(t, 0.6) * 0.5 + shade * 0.32) * 8) / 8, [x, y]);
    }
  }
  return svg(w, h, [...groups.values()], color, 'preserveAspectRatio="xMidYMin slice"');
}

/** One small plot, seen from a corner, with a crop standing in it. */
export function plot({ w = 600, h = 400, color = '#1f7a3d' } = {}) {
  const soil = { size: 2.1, opacity: 0.6, points: [] }, crop = { size: 3.1, opacity: 1, points: [] }, side = { size: 1.9, opacity: 0.5, points: [] };
  const at = (x, y, z) => [w / 2 + (x - y) * 27, h * 0.2 + (x + y) * 13.5 - z * 27];
  for (let x = 0; x <= 10; x += 0.2) for (let y = 0; y <= 10; y += 0.25) soil.points.push(at(x, y, 0.22 * Math.cos(x * Math.PI * 2)));
  for (let x = 1; x < 10; x++) for (let y = 0.4; y < 10; y += 0.55) for (let k = 0; k < 6; k++) {
    const lean = (noise(x, y * 9) - 0.5) * 0.5, up = k / 5;
    crop.points.push(at(x + lean * up, y + lean * up, 0.25 + up * (0.75 + noise(y * 3, x) * 0.5)));
  }
  for (let i = 0; i <= 10; i += 0.22) for (let d = 1; d <= 5; d++) side.points.push(at(10, i, -d * 0.24), at(i, 10, -d * 0.24));
  return svg(w, h, [side, soil, crop], color);
}
