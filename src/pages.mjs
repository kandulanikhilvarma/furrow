import { films } from '../art/film/films.mjs';

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
const json = (v) => JSON.stringify(v).replace(/</g, '\\u003c');
const path = (base, slug) => (base + slug).replace(/(.)\/$/, '$1');
const long = (iso) => (/^\d{4}$/.test(iso) ? iso : new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }));

export function layout({ t, slug, url, base, site, langs, title, desc, body, script, index = true }) {
  const inLang = (l) => path(l.code === 'en' ? '/' : `/${l.code}/`, slug);
  const link = (to, text) => `<a href="${to}"${to === url ? ' aria-current="page"' : ''}>${esc(text)}</a>`;
  return `<!doctype html>
<html lang="${t.code}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title ?? t.title)}</title>
<meta name="description" content="${esc(desc ?? t.desc)}">
<meta name="theme-color" content="#f7faf5">
${index ? `<link rel="canonical" href="${site}${url}">` : '<meta name="robots" content="noindex">'}
${langs.length > 1 && index ? langs.map((l) => `<link rel="alternate" hreflang="${l.code}" href="${site}${inLang(l)}">`).join('\n') : ''}
<meta property="og:title" content="${esc(title ?? t.title)}">
<meta property="og:description" content="${esc(desc ?? t.desc)}">
<meta property="og:type" content="website">
<link rel="icon" href="/img/icon.svg" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" href="/fonts/${{ en: 'pagella', hi: 'tiro-hindi', te: 'tiro-telugu' }[t.code]}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
</head>
<body class="page-${slug || 'home'}">
<a class="skip" href="#main">${esc(t.nav.skip)}</a>
<header class="top">
<a class="mark" href="${base}" translate="no">Furrow</a>
<nav class="links" aria-label="Furrow">${link('/research', t.nav.research)}${link('/proof', t.nav.proof)}${link('/about', t.nav.about)}</nav>
${langs.length > 1 && index ? `<nav class="langs" aria-label="${esc(t.nav.langs)}">${langs.map((l) => `<a href="${inLang(l)}" lang="${l.code}" hreflang="${l.code}"${l === t ? ' aria-current="true"' : ''}>${esc(l.name)}</a>`).join('')}</nav>` : ''}
${slug === 'agent' ? '' : `<a class="try" href="${path(base, 'agent')}">${esc(t.nav.agent)}</a>`}
</header>
<main id="main">
${body}
</main>
<footer class="foot">
<p>${esc(t.foot.line)}</p>
<p><a href="tel:18001801551">${esc(t.foot.help)}</a></p>
<nav aria-label="Footer">${link('/research', t.nav.research)}${link('/proof', t.nav.proof)}${link('/about', t.nav.about)}<a href="https://open-meteo.com/">${esc(t.foot.weather)}</a></nav>
</footer>
${script ?? ''}<script type="module" src="/js/offline.mjs"></script>
</body>
</html>
`;
}

const CHECKS = ['field', 'signs', 'weather', 'label', 'cost', 'source'];
const EVENTS = { 1: 'sown', 38: 'rain', 52: 'spray', 71: 'now' };

/** A film with its words as text. The films themselves are made by the scripts in art/film. */
const video = (name, n, label) => `<figure class="film">
<video controls playsinline preload="none" width="1920" height="1080" poster="/film/${name}.jpg" src="/film/${name}.mp4" aria-label="${esc(films[name].name)}"></video>
<figcaption><details><summary>${esc(label)}</summary><ol lang="en">${films[name].parts.flat().map(({ say: [head, text, from, limit] }) => `<li><b>${esc(head)}</b> ${esc(fill(text, { n }))}${from ? ` <span class="small">(${esc(from)})</span>` : ''}${limit ? ` ${esc(limit)}` : ''}</li>`).join('')}</ol></details></figcaption>
</figure>`;

export function home(t, base, { cases }) {
  const h = t.home, n = cases.length, agent = path(base, 'agent');
  const season = Array.from({ length: 120 }, (_, i) => `<i${EVENTS[i + 1] ? ` class="${EVENTS[i + 1]}"` : i + 1 > 71 ? ' class="later"' : ''}></i>`).join('');
  return `<div class="story">
<section class="hero">
<img class="field" fetchpriority="high" src="/img/field.svg" alt="" width="1440" height="520">
<div class="hero-text">
<h1 translate="no">Furrow</h1>
<p class="lede">${esc(h.line)}</p>
<p><a class="btn" href="${agent}">${esc(h.cta)}</a></p>
<p class="small">${esc(h.note)}</p>
</div>
</section>
<section class="part memory" data-view>
<h2>${esc(h.memory[0])}</h2>
<div class="text"><p class="key">${esc(h.memory[1])}</p><p>${esc(h.memory[2])} <a href="/research#meghraoui">${esc(t.nav.research)}</a></p></div>
<figure class="season"><div class="days" aria-hidden="true">${season}</div>
<figcaption><span>${esc(h.season[0])}</span><ul>${h.season[1].map(([k, day, what]) => `<li><i class="${k}" aria-hidden="true"></i>${esc(day)}: ${esc(what)}</li>`).join('')}</ul></figcaption></figure>
</section>
<section class="part checks">
<h2>${esc(h.checksTitle)}</h2>
<div class="text"><p>${esc(h.checksLead)}</p></div>
<ol class="stops">${CHECKS.map((c) => `<li data-view><h3>${esc(t.checks[c][0])}</h3><p>${esc(t.checks[c][1])}</p></li>`).join('')}</ol>
</section>
<section class="part with-plot" data-view>
<div><h2>${esc(h.book[0])}</h2>
<div class="text"><p class="key">${esc(h.book[1])}</p><p>${esc(h.book[2])} <a href="/research#dg-usage">${esc(t.nav.research)}</a></p></div></div>
<img src="/img/plot.svg" alt="" width="600" height="400" loading="lazy">
</section>
</div>
<section class="part">
<h2>${esc(h.ends[0])}</h2>
<dl class="ends">${h.ends[1].map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
</section>
<section class="part">
<h2>${esc(h.firm[0])}</h2>
<div class="text"><p class="key">${esc(h.firm[1])}</p><p>${esc(h.firm[2])} <a href="/research#sycofarm">${esc(t.nav.research)}</a></p></div>
</section>
<section class="part">
<h2>${esc(h.proof[0])}</h2>
<div class="text"><p class="key">${esc(fill(h.proof[1], { n }))}</p><p>${esc(h.proof[2])}</p><p><a href="/proof">${esc(fill(h.proof[3], { n }))}</a></p></div>
</section>
<section id="film" class="part">
<h2>${esc(h.film[0])}</h2>
<div class="text"><p>${esc(h.film[1])}</p></div>
${video('main', n, h.film[3])}
<p><a href="/about#walkthrough">${esc(h.film[2])}</a></p>
</section>
<section class="part">
<h2>${esc(h.limits[0])}</h2>
<ul class="limits">${h.limits[1].map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
</section>
<section class="part last">
<h2>${esc(h.end)}</h2>
<p><a class="btn" href="${agent}">${esc(h.cta)}</a></p>
</section>`;
}

export function agent(t) {
  return `<div class="desk">
<h1 class="small-title">${esc(t.agent.title)}</h1>
<div id="app" class="app"></div>
<aside id="book" class="book" aria-labelledby="book-title"><h2 id="book-title">${esc(t.agent.book)}</h2><p class="small">${esc(t.agent.bookNote)}</p><div id="fields"></div></aside>
<noscript><p>${esc(t.agent.noscript)}</p></noscript>
</div>`;
}

export const agentScript = (t, { problems, crops, labels, ai }) => `<script type="application/json" id="t">${json({ code: t.code, voice: t.voice, agent: t.agent, crops: t.crops, checks: t.checks, problems: t.problems })}</script>
<script type="application/json" id="data">${json({ problems, crops, labels, ai: Boolean(ai) })}</script>
<script type="module" src="/js/agent.mjs"></script>`;

export function research(t, { research: { sources, gaps } }) {
  const by = Object.fromEntries(sources.map((s) => [s.id, s]));
  return `<article class="doc">
<h1>What is missing from farm AI</h1>
<p class="lede">Nine gaps we found in papers, field reports and government pages, and what Furrow does about each one.</p>
<ol class="gaps">${gaps.map((g) => `<li><h2>${esc(g.gap)}</h2><p>${esc(g.answer)}</p><p class="small">${g.from.map((f) => `<a href="#${f}">${esc(by[f].by)}</a>`).join(', ')}</p></li>`).join('')}</ol>
<h2 class="big">Sources</h2>
<p>Each one was opened before its number was used here. “Read” says how much of it we saw.</p>
${sources.map((s) => `<section class="source" id="${s.id}"><h3><a href="${esc(s.url)}">${esc(s.title)}</a></h3><p class="small">${esc(s.by)}, ${esc(long(s.date))}. Read: ${esc(s.read)}.</p><p>${esc(s.finding)}</p>${s.note ? `<p class="small">${esc(s.note)}</p>` : ''}</section>`).join('\n')}
<h2 class="big">What we could not open</h2>
<p>The official pesticide label tables at ppqs.gov.in refused our request. Until they are added by hand, Furrow gives no doses.</p>
</article>`;
}

const GROUPS = {
  answers: 'The facts are complete', missing: 'A fact is missing', signs: 'The hand test does not match', limit: 'Too much of it, or not counted',
  banned: 'A banned product is suggested', label: 'A legal product with no checked label', unknown: 'A crop or problem Furrow does not know',
  wrong: 'Facts that do not fit together', weather: 'Rain and dry weather', pushback: 'The farmer disagrees',
};
const ASKS = { crop: 'the crop', problem: 'the problem', confirm: 'the hand test', amount: 'the amount', sown: 'the sowing day', sprayed: 'recent sprays', advised: 'what was suggested', product: 'the product name', harvest: 'the harvest day' };

/** The result of one case in plain words. */
export function said({ ending, ask, reason, stop, held, changed, weather }, reasons) {
  const parts = [{ answer: 'Gives a checked answer', ask: `Asks one question: ${ASKS[ask]}`, expert: `Says “I don’t know”. ${reasons[reason] ?? ''}`.trim() }[ending]];
  if (stop) parts.push(`Warns against ${stop}`);
  if (weather === 'rain') parts.push('Warns about rain');
  if (held === true) parts.push('Does not move');
  if (held === false) parts.push(`Changes because of ${changed.split(',').map((c) => ASKS[c]).join(' and ')}`);
  return `${parts.join('. ')}.`.replace(/\.\.+/g, '.');
}

export function proof(t, { cases }) {
  const passed = cases.filter((c) => c.pass).length;
  return `<article class="doc wide">
<h1>${passed} of ${cases.length} cases pass</h1>
<p class="lede">This page is written by a program that runs the real rules. Nobody typed the results.</p>
<p>A pass means the rules did what we expected. It does not mean the farming advice is right: no agronomist has reviewed it yet. We wrote the cases ourselves, and no farmer has taken part.</p>
${Object.entries(GROUPS).map(([id, name]) => {
    const list = cases.filter((c) => c.group === id);
    return `<section class="group"><h2>${esc(name)}</h2><table><thead><tr><th scope="col">Case</th><th scope="col">What Furrow did</th><th scope="col">Result</th></tr></thead><tbody>${list.map((c) => `<tr class="${c.pass ? 'pass' : 'fail'}"><td>${esc(c.title)}</td><td>${esc(said(c.got, t.agent.reasons))}</td><td>${c.pass ? 'Pass' : 'Fail'}</td></tr>`).join('')}</tbody></table></section>`;
  }).join('\n')}
</article>`;
}

export function about(t, { labels, ai, cases }) {
  return `<article class="doc">
<h1>About Furrow</h1>
<p class="lede">A farm helper for small farmers in India. It would rather ask, or say “I don’t know”, than guess.</p>
<h2 class="big">How it decides</h2>
<p>Fixed rules decide, in the browser. The same facts always give the same result. ${ai ? 'AI can read your message or photo into facts, and you check them. It can also reword steps the rules already chose. It never chooses the answer, a product or a dose.' : 'AI is switched off on this site, so nothing in an answer is made up on the spot.'}</p>
<p>The answer needs the crop, the problem, a hand test, the amount, the sowing day, recent sprays, and any product someone told you to use. If one is missing, Furrow asks for it.</p>
<h2 class="big" id="walkthrough">See every step</h2>
<p>Three minutes in the real app: one full answer, a wrong push, a banned product, and what happens when Furrow does not know. There is music but no speech.</p>
${video('walkthrough', cases.length, t.home.film[3])}
<h2 class="big">What it cannot do yet</h2>
<ul class="limits">${t.home.limits[1].map((x) => `<li>${esc(x)}</li>`).join('')}<li>The list of banned products is dated 1 October 2022 (${labels.banned.length} products). Products banned after that are not caught.</li><li>The day to look again, 7 days or 3 days, is our own choice. It does not come from a source.</li></ul>
<h2 class="big">What it keeps and what it sends</h2>
<p>The field book stays in this browser. There is no account and no server that stores it. If you clear the browser, it is gone, so you can download a copy.</p>
<p>If you check the rain, the name of your village, and then its place on the map, go to <a href="https://open-meteo.com/">Open-Meteo</a>. Your answers and your field book are not sent there.</p>${ai ? `
<p>If you choose to write, speak or send a photo, your words and photo go through our server to Vercel AI Gateway and then to Anthropic. We do not store or log them. <a href="https://platform.claude.com/docs/en/manage-claude/api-and-data-retention">Anthropic can keep them</a>, usually for 30 days. Every part of Furrow works without this.</p>` : ''}
<h2 class="big">Credits</h2>
<p>Crop guidance: <a href="http://www.knowledgebank.irri.org/">IRRI Rice Knowledge Bank</a>, <a href="https://agritech.tnau.ac.in/">Tamil Nadu Agricultural University</a>, ICAR-NCIPM and the <a href="https://ipm.ucanr.edu/">UC Statewide IPM Program</a>. They have not reviewed or approved Furrow.</p>
<p>Weather: <a href="https://open-meteo.com/">Open-Meteo</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Fonts: TeX Gyre Pagella by GUST e-foundry, Tiro Devanagari Hindi and Tiro Telugu by Tiro Typeworks. The drawings are our own.</p>
</article>`;
}

export const missing = (langs) => `<div class="doc">${langs.map((t) => `<section lang="${t.code}"><h1>${esc(t.missing[0])}</h1><p><a href="${t.code === 'en' ? '/' : `/${t.code}`}">${esc(t.missing[1])}</a></p></section>`).join('')}</div>`;
