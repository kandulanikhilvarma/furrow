// The field book: a plain object kept on the farmer's phone. These functions never touch storage themselves.
import { addDays } from './calc.mjs';
import { SPRAY_DAYS, daysBetween } from './engine.mjs';

export const KEY = 'furrow-book';
const KINDS = ['check', 'spray', 'result'];
const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const isDay = (v) => daysBetween(v, v) === 0;

export const emptyBook = () => ({ v: 1, fields: [] });

/** Reads whatever was saved. Anything damaged is left out, so a bad entry cannot lock the farmer out. */
export function readBook(raw) {
  if (raw?.v !== 1 || !Array.isArray(raw.fields)) return emptyBook();
  return {
    v: 1,
    fields: raw.fields.filter((f) => f && typeof f.id === 'string' && typeof f.crop === 'string' && isDay(f.sown)).map((f) => ({
      id: f.id, name: text(f.name, 40), crop: f.crop, sown: f.sown,
      ...(Number.isFinite(f.place?.lat) && Number.isFinite(f.place?.lon) && { place: { name: text(f.place.name, 80), lat: f.place.lat, lon: f.place.lon } }),
      log: (Array.isArray(f.log) ? f.log : []).filter((e) => e && KINDS.includes(e.kind) && isDay(e.date)),
    })),
  };
}

export function addField(book, { name, crop, sown }) {
  const id = `f${1 + Math.max(0, ...book.fields.map((f) => Number(f.id.slice(1)) || 0))}`;
  return { id, book: { ...book, fields: [...book.fields, { id, name: text(name, 40), crop, sown, log: [] }] } };
}

const change = (book, id, edit) => ({ ...book, fields: book.fields.map((f) => (f.id === id ? edit(f) : f)) });
export const setPlace = (book, id, place) => change(book, id, (f) => ({ ...f, place }));
export const addEntry = (book, id, entry) => change(book, id, (f) => ({ ...f, log: [...f.log, entry] }));
export const removeField = (book, id) => ({ ...book, fields: book.fields.filter((f) => f.id !== id) });

/** What the book already knows, so the farmer is not asked twice. A spray that was not written down is still asked about. */
export function knownFacts(field, today) {
  const recent = field.log.some((e) => e.kind === 'spray' && inside(daysBetween(e.date, today), SPRAY_DAYS));
  return { crop: field.crop, sown: field.sown, ...(recent && { sprayed: 'yes' }) };
}
const inside = (age, limit) => age >= 0 && age <= limit;

/** Checks whose day to look again has come and that have no result yet, oldest first. */
export function due(book, today) {
  return book.fields.flatMap((field) => field.log
    .filter((e) => e.kind === 'check' && e.again && e.again <= today && !field.log.some((r) => r.kind === 'result' && r.of === e.date && r.problem === e.problem))
    .map((entry) => ({ field, entry })))
    .sort((a, b) => a.entry.again.localeCompare(b.entry.again));
}

export const checkEntry = (result, today) => ({ kind: 'check', date: today, problem: result.problem, ending: result.ending, ...(result.recheck && { again: addDays(today, result.recheck) }) });
