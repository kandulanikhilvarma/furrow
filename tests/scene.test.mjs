import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { between, camera, wanted } from '../site/js/scene.mjs';

const plain = { search: '', reduced: false, saveData: false, memory: 8 };

test('the scene stays off for reduced motion, data saving and small phones', () => {
  assert.equal(wanted(plain), true);
  assert.equal(wanted({ ...plain, memory: undefined }), true);
  assert.equal(wanted({ ...plain, reduced: true }), false);
  assert.equal(wanted({ ...plain, saveData: true }), false);
  assert.equal(wanted({ ...plain, memory: 2 }), false);
  assert.equal(wanted({ ...plain, search: '?scene=off' }), false);
});

test('each view holds still, then moves to the next, and never overshoots', () => {
  const stops = [0, 1000, 2000];
  assert.deepEqual(between(stops, -50), [0, 0, 0]);
  assert.deepEqual(between(stops, 100), [0, 1, 0]);
  const [from, to, half] = between(stops, 1500);
  assert.deepEqual([from, to], [1, 2]);
  assert.ok(Math.abs(half - 0.5) < 1e-9);
  assert.deepEqual(between(stops, 9999), [2, 2, 0]);
  let last = 0;
  for (let y = 0; y < 2000; y += 7) { const [a, , t] = between(stops, y); assert.ok(a + t >= last - 1e-9 && t <= 1); last = a + t; }
});

test('the camera puts what it looks at in the middle, moved by the shift', () => {
  const m = camera({ eye: [0, -10, 2], look: [0, 0, 2], fov: 40, shift: [0.4, -0.1] }, 1.6);
  const at = (p) => { const c = [0, 1, 2, 3].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]); return c.map((v) => v / c[3]); };
  const [x, y, z] = at([0, 0, 2]);
  assert.ok(Math.abs(x - 0.4) < 1e-5 && Math.abs(y + 0.1) < 1e-5 && z > -1 && z < 1);
  assert.ok(at([1, 0, 2])[0] > x, 'east is to the right');
  assert.ok(at([0, 0, 3])[1] > y, 'up is up');
});

test('the farm file matches its own header', async () => {
  const raw = await readFile('site/img/farm.bin'), long = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + long));
  const sum = (a) => a.reduce((x, y) => x + y);
  assert.equal(raw.length, 4 + long + sum(head.faces) * 18 + sum(head.lines) * 12);
  assert.equal((4 + long) % 2, 0);
  assert.equal(head.stops.length, 6);
  assert.equal(head.faces.length, 8);
});
