import { readFileSync } from 'node:fs';
import en from '../src/en.mjs';
import hi from '../src/hi.mjs';
import te from '../src/te.mjs';
import { handle } from '../src/ai.mjs';

const { problems, crops } = JSON.parse(readFileSync(new URL('../content/problems.json', import.meta.url), 'utf8'));
const labels = JSON.parse(readFileSync(new URL('../content/labels.json', import.meta.url), 'utf8'));

export default {
  fetch: (request) => handle(request, { env: process.env, fetch: globalThis.fetch, texts: { en, hi, te }, data: { problems, crops, labels } }),
};
