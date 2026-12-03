// A supplier never reads a copy key (3 Dec 2026, review of the 70 supplier captures, item S2).
//
// The review found "sd_t_catalogue" on the Documents tab and "respond_faster_t" / "respond_faster_b" on
// Insights. Both copy lookups (`ws` in src/components/portal/supplier/workspaceCopy.ts and `t` in
// src/components/portal/supplier/core/copy.ts) fall back to the key itself when the row is missing, so a
// key with no words is printed to the supplier as it stands. This check reads source only (no network,
// no browser) and fails when:
//   1. a literal key handed to `ws(...)` anywhere in the supplier portal has no English row;
//   2. a literal key handed to core/copy's `t(...)` in a file that imports it has no English row;
//   3. a lookup built from a server code (a hint code, a supporting-document type) can print a raw key:
//      hints are filtered through `wsHas`, document types are named through `wsCode`;
//   4. `wsCode` returns something shaped like a copy key for a type it has no words for.
// The supplier portal is English only (founder ruling 1008), so only the English table is asked.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = join(import.meta.dirname, '..', '..');
const SUP = join(ROOT, 'src/components/portal/supplier');
const { WORKSPACE_COPY, wsCode, wsHas } = await import(pathToFileURL(join(SUP, 'workspaceCopy.ts')).href);
// core/copy exports only t(); a key is present when t() answers with something other than the key, or, for the
// two English rows that are their own key (`you`, `selected`), when the table's source names it.
const { t: coreT } = await import(pathToFileURL(join(SUP, 'core/copy.ts')).href);
const CORE_SRC = readFileSync(join(SUP, 'core/copy.ts'), 'utf8');
const coreRow = (k) => new RegExp(`[{,\\s]${k}\\s*:`).test(CORE_SRC);
const EN = WORKSPACE_COPY.en;
const KEY_SHAPE = /^[a-z]+(_[a-z0-9]+)+$/;

const files = [
  ...readdirSync(SUP, { recursive: true }).filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f)).map((f) => join(SUP, f)),
  join(ROOT, 'src/components/portal/SupplierPortal.tsx'),
  join(ROOT, 'src/app/[locale]/portal/page.tsx'),
];
const src = Object.fromEntries(files.map((f) => [relative(ROOT, f), readFileSync(f, 'utf8')]));

// The first argument after `lang` of every `<fn>(lang, …)` call, cut at the comma or bracket that closes it.
function keyArgs(text, fn) {
  const out = [];
  const re = new RegExp(`(?<![\\w.])${fn}\\(\\s*[\\w.]+\\s*,\\s*`, 'g');
  for (let m; (m = re.exec(text));) {
    let i = re.lastIndex, depth = 0, quote = null, arg = '';
    for (; i < text.length; i++) {
      const c = text[i];
      if (quote) { arg += c; if (c === quote && text[i - 1] !== '\\') quote = null; continue; }
      if (c === "'" || c === '"' || c === '`') { quote = c; arg += c; continue; }
      if ('([{'.includes(c)) depth++;
      if (')]}'.includes(c)) { if (depth === 0) break; depth--; }
      if (c === ',' && depth === 0) break;
      arg += c;
    }
    out.push(arg.trim());
  }
  return out;
}
// Whole literal keys in an argument. A literal joined with `+` is a prefix or suffix, not a key: rule 3 covers those.
// A literal compared against (`x === 'banned' ? …`) is a value, not a key, and is skipped.
const literals = (arg) => (/[+`]/.test(arg) ? [] : [...arg.matchAll(/(?<![=!]==?\s*)'([a-z][a-z0-9_]*)'/g)].map((m) => m[1]));

test('every literal key handed to ws() in the supplier portal has English words', () => {
  const missing = [];
  let seen = 0;
  for (const [file, text] of Object.entries(src)) {
    if (!/\bws\b/.test(text)) continue;
    for (const arg of keyArgs(text, 'ws')) for (const k of literals(arg)) { seen++; if (EN[k] == null) missing.push(`${file}: ${k}`); }
  }
  assert.ok(seen > 50, `found only ${seen} ws() keys; the reader has stopped finding the calls`);
  assert.deepEqual(missing, []);
});

test('every literal key handed to core/copy t() has English words', () => {
  const missing = [];
  let seen = 0;
  for (const [file, text] of Object.entries(src)) {
    if (!/import \{[^}]*\bt\b[^}]*\} from '[^']*core\/copy'|import \{ t \} from '\.\/copy'/.test(text)) continue;
    for (const arg of keyArgs(text, 't')) for (const k of literals(arg)) { seen++; if (coreT('en', k) === k && !coreRow(k)) missing.push(`${file}: ${k}`); }
  }
  assert.ok(seen > 100, `found only ${seen} t() keys; the reader has stopped finding the calls`);
  assert.deepEqual(missing, []);
});

test('a lookup built from a server code goes through wsHas or wsCode', () => {
  const ins = src['src/components/portal/supplier/SupplierInsightsSummary.tsx'];
  assert.match(ins, /hints\.filter\(\(h\) => wsHas\(h\.code \+ '_t'\) && wsHas\(h\.code \+ '_b'\)\)/, 'hints are drawn only when both their words exist');
  for (const [file, text] of Object.entries(src)) {
    assert.doesNotMatch(text, /\bws\(\s*\w+\s*,\s*'sd_t_'\s*\+/, `${file} builds a document-type key by hand; use wsCode(lang, 'sd_t_', type)`);
  }
  // Every server type has its own words, so wsCode's fallback is a safety net and not the normal path.
  const sd = readFileSync(join(ROOT, 'supabase/functions/supplier_portal/supporting_documents.ts'), 'utf8');
  const types = [...(sd.match(/SUPPORTING_TYPES = \[([^\]]+)\]/) || [, ''])[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
  assert.ok(types.length >= 5, 'found ' + types.length + ' supporting-document types');
  for (const ty of types) assert.ok(wsHas('sd_t_' + ty), 'no words for document type ' + ty);
});

test('wsCode names an unknown type in words, never as a key', () => {
  for (const code of ['catalogue', 'trade_licence_copy', 'x', '']) {
    const s = wsCode('en', 'sd_t_', code);
    assert.ok(s && !KEY_SHAPE.test(s) && !s.includes('sd_t_'), `wsCode('${code}') gave "${s}"`);
  }
  assert.equal(wsCode('en', 'sd_t_', 'brochure'), EN.sd_t_brochure);
  assert.equal(wsCode('en', 'sd_t_', 'trade_licence_copy'), 'Trade licence copy');
});

test('no English row is itself shaped like a key', () => {
  const bad = Object.entries(EN).filter(([, v]) => KEY_SHAPE.test(v.trim())).map(([k]) => k);
  assert.deepEqual(bad, []);
});
