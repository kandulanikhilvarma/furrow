// Dates, weather, place names and the calendar file. Taken from Aritha.

export function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function calendarFile({ title, date, note, stamp }) {
  const esc = (s) => s.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const day = date.replace(/-/g, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Furrow//EN', 'BEGIN:VEVENT', `UID:${day}-check@furrow`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${day}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(note)}`, 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}

// --- place names --------------------------------------------------------------
// Hindi and Telugu letters sit at the same offsets in their Unicode blocks, so one table spells both in Latin.
const LETTERS = { 5: 'a', 6: 'a', 7: 'i', 8: 'i', 9: 'u', 10: 'u', 11: 'ri', 14: 'e', 15: 'e', 16: 'ai', 18: 'o', 19: 'o', 20: 'au' };
const SIGNS = { 0x3e: 'a', 0x3f: 'i', 0x40: 'i', 0x41: 'u', 0x42: 'u', 0x43: 'ri', 0x46: 'e', 0x47: 'e', 0x48: 'ai', 0x4a: 'o', 0x4b: 'o', 0x4c: 'au', 0x4d: '' };
// Towns whose English spelling does not follow from the letters.
const IRREGULAR = { Nasik: 'Nashik', Haidarabad: 'Hyderabad', Haidarabadu: 'Hyderabad', Mahabubnagar: 'Mahbubnagar', Vishakhapatnam: 'Visakhapatnam' };
const CONSONANTS = 'k kh g gh n ch chh j jh n t th d dh n t th d dh n n p ph b bh m y r r l l l v sh sh s h'.split(' ');

/** Latin spellings worth searching for, best guess first. Empty when the name is already in Latin letters. */
export function latinSpellings(name) {
  let out = '';
  let open = false; // the last consonant still carries its built-in "a"
  for (const ch of name.normalize('NFC')) {
    const code = ch.codePointAt(0);
    const at = code >= 0x900 && code < 0x980 ? code - 0x900 : code >= 0xc00 && code < 0xc80 ? code - 0xc00 : -1;
    if (at === 0x3c || code === 0x200c || code === 0x200d) continue;
    if (at in SIGNS) { out += SIGNS[at]; open = false; continue; }
    if (open) out += 'a';
    open = false;
    if (at in LETTERS) out += LETTERS[at];
    else if (at >= 0x15 && at <= 0x39) { out += CONSONANTS[at - 0x15]; open = true; }
    else if (at === 1 || at === 2) out += '~';
    else if (at === -1) out += ch;
  }
  out = out.replace(/~(?=[pbmn]|$)/g, 'm').replace(/~/g, 'n').trim();
  if (!out || out === name.trim()) return [];
  const title = (f) => f[0].toUpperCase() + f.slice(1);
  const bare = out.replace(/u$/, '');
  const forms = [out, bare, bare.replace(/v/g, 'w'), bare.replace(/v(?!.*v)/, 'w'), bare.replace(/^sh/, 's')].map(title);
  return [...new Set([IRREGULAR[forms[0]] ?? forms[0], ...forms])].slice(0, 5);
}

/** The biggest town among search results, or the first place of any kind. */
export function pickPlace(results = []) {
  const here = results.filter((r) => r.country_code === 'IN');
  const towns = here.filter((r) => /^(PPL|ADM)/.test(r.feature_code));
  return towns.sort((a, b) => (b.population ?? 0) - (a.population ?? 0))[0] ?? here[0];
}

/** Will it rain on this field in the next 24 hours? Hours are {time, rain, rainChance}, `now` is "YYYY-MM-DDTHH". */
export function rainAhead(hours, now) {
  const next = hours.filter((h) => h.time.slice(0, 13) >= now).slice(0, 24);
  if (next.length < 24 || next.some((h) => !Number.isFinite(h.rain) || !Number.isFinite(h.rainChance))) return null;
  const mm = next.reduce((sum, h) => sum + h.rain, 0);
  const chance = Math.max(...next.map((h) => h.rainChance));
  return { state: mm >= 1 || chance >= 50 ? 'rain' : 'dry', mm: Math.round(mm * 10) / 10, chance };
}
