// A trade/category as the customer should read it. Categories arrive from the database as slugs or
// loose English ("hvac", "Fit-Out", "painting"); an Arabic page printed them raw (portal audit
// 14 Sep 2026). The Arabic words are the ones already held in src/content/categories.json.
import cats from '@/content/categories.json';

const ACRONYMS = new Set(['HVAC', 'MEP', 'AV', 'IT', 'CCTV', 'BOQ', 'DB', 'MDB']);
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const INDEX = new Map<string, { en: string; ar: string }>();
for (const c of cats.items) {
  INDEX.set(norm(c.code), c);
  INDEX.set(norm(c.en), c);
  // "HVAC / Air Conditioning", "Plumbing & Sanitary": the first part alone is how a request names it.
  INDEX.set(norm(c.en.split(/\s*[/&(]\s*/)[0]), c);
}
// EVERY PART OF A NAME, NOT ONLY THE FIRST (review of 3 Dec 2026, C1): a request on the capability taxonomy's own code
// ("joinery", supabase/functions/inquiry_intake) matched nothing here, because "Carpentry & Joinery" was indexed under
// "carpentry" alone, and the Arabic page printed "Joinery". The later parts are indexed too, never over a key already
// taken, so "Curtains" stays with the entry that names it first. No new wording: the Arabic is the entry's own.
for (const c of cats.items) {
  // A bracketed gloss ("MEP (Mechanical, Electrical, Plumbing)") is not a name of the trade, so it is not indexed.
  for (const part of c.en.replace(/\([^)]*\)/g, '').split(/\s*[/&]\s*/).slice(1)) {
    const k = norm(part);
    if (k && !INDEX.has(k)) INDEX.set(k, c);
  }
}

/** "hvac" -> "HVAC", "fit-out" -> "Fit-Out", "painting" -> "Painting". */
function cased(s: string): string {
  return s.replace(/[A-Za-z]+/g, (w) => (ACRONYMS.has(w.toUpperCase()) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()));
}

export function categoryLabel(name: string, lang: string): string {
  const raw = String(name ?? '').trim();
  if (!raw) return raw;
  const hit = INDEX.get(norm(raw));
  if (lang === 'ar' && hit) return hit.ar;
  return cased(raw.replace(/[_]+/g, ' '));
}
