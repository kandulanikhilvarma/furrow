// Builds the whole site into dist/. No packages: text + data + templates.
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { isOn } from '../src/ai.mjs';
import en from '../src/en.mjs';
import hi from '../src/hi.mjs';
import te from '../src/te.mjs';
import { about, agent, agentScript, home, layout, missing, proof, research } from '../src/pages.mjs';
import { field, plot } from './lib/dots.mjs';
import { runCases } from './lib/run-cases.mjs';

const SITE = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:4173')).replace(/\/$/, '');
const LANGS = [en, hi, te];
const read = async (f) => JSON.parse(await readFile(`content/${f}.json`, 'utf8'));
const out = async (path, body) => { await mkdir(dirname(join('dist', path)), { recursive: true }); await writeFile(join('dist', path), body); };

const [{ problems, crops }, labels, suite, sources] = await Promise.all(['problems', 'labels', 'cases', 'research'].map(read));
const data = { problems, crops, labels, research: sources, cases: runCases(suite, { problems, crops, labels }), ai: isOn(process.env) };

await rm('dist', { recursive: true, force: true });
await cp('site', 'dist', { recursive: true });
await out('img/field.svg', field());
await out('img/plot.svg', plot());

const urls = [];
const page = async (url, options) => { urls.push(url); await out(`${url === '/' ? 'index' : url.slice(1)}.html`, layout({ url, site: SITE, ...options })); };
for (const t of LANGS) {
  const base = t.code === 'en' ? '/' : `/${t.code}/`;
  await page(t.code === 'en' ? '/' : `/${t.code}`, { t, base, slug: '', langs: LANGS, body: home(t, base, data), script: '<script type="module" src="/js/scene.mjs"></script>' });
  await page(`${base}agent`, { t, base, slug: 'agent', langs: LANGS, title: `${t.agent.title} | Furrow`, body: agent(t), script: agentScript(t, data) });
}
const english = { t: en, base: '/', langs: [en] };
await page('/research', { ...english, slug: 'research', title: 'What is missing from farm AI | Furrow', desc: 'Nine gaps in farm AI, each with its sources, and what Furrow does about them.', body: research(en, data) });
await page('/proof', { ...english, slug: 'proof', title: 'Test results | Furrow', desc: 'Every test case for Furrow’s rules, with what happened.', body: proof(en, data) });
await page('/about', { ...english, slug: 'about', title: 'About | Furrow', desc: 'How Furrow decides, what it cannot do yet, and what it keeps.', body: about(en, data) });
await out('404.html', layout({ ...english, slug: '404', url: '/404', langs: LANGS, title: 'Not found | Furrow', body: missing(LANGS), index: false }));
await out('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>\n`);
await out('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);

// The offline copy changes name whenever any page, style or script changes.
const shell = [...urls, '/styles.css', ...(await readdir('site/js')).filter((f) => f !== 'scene.mjs').map((f) => `/js/${f}`), '/img/field.svg', '/img/plot.svg', '/img/icon.svg', '/manifest.webmanifest'];
const hash = createHash('sha256');
for (const u of shell) hash.update(await readFile(join('dist', u === '/' ? 'index.html' : /\.\w+$/.test(u) ? u : `${u}.html`)));
const sw = await readFile('site/sw.js', 'utf8');
await out('sw.js', sw.replace("'dev'", `'${hash.digest('hex').slice(0, 10)}'`).replace('[]', JSON.stringify(shell)));
console.log(`Built ${urls.length + 1} pages for ${SITE}. ${data.cases.filter((c) => c.pass).length} of ${data.cases.length} cases pass. AI is ${data.ai ? 'on' : 'off'}.`);
