// THE SOCIAL LINKS ARE THE OWNER'S FIVE (owner's list, 3 Dec 2026).
// Instagram, LinkedIn, TikTok, YouTube, Facebook, in that order, URLs character for character, no X/Twitter,
// one data file (src/lib/socials.ts) read by BOTH the footer and the JSON-LD sameAs, and every footer anchor
// opens in a new tab with rel="noopener noreferrer". The old handles (official.quotesdone, quotesdone.UAE,
// QuotesdoneUAE) must not be displayed or emitted anywhere in src or messages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FIVE = [
  ['instagram', 'https://www.instagram.com/quotesdone.technologies'],
  ['linkedin', 'https://www.linkedin.com/company/quotesdone/'],
  ['tiktok', 'https://www.tiktok.com/@quotesdone.technologies'],
  ['youtube', 'https://youtube.com/@quotesdone.technologies'],
  ['facebook', 'https://www.facebook.com/share/1Bm84ttJGy/'],
];
const read = (p) => readFileSync(p, 'utf8');
const rows = [...read('src/lib/socials.ts').matchAll(/\{ key: '([^']+)', name: '([^']+)', href: '([^']+)', d: '([^']+)' \}/g)];

function walk(dir, out = []) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}

test('the data file holds exactly the owner\'s five hrefs, in order, each with icon path data', () => {
  assert.deepEqual(rows.map((r) => [r[1], r[3]]), FIVE);
  for (const r of rows) assert.ok(r[4].length > 40 && /^M/.test(r[4]), `${r[1]} has no icon path`);
  assert.doesNotMatch(read('src/lib/socials.ts'), /^import /m, 'the data file must have no imports');
});

test('the footer and the JSON-LD both use the data file and carry no list of their own', () => {
  const footer = read('src/components/SiteFooter.tsx');
  const seo = read('src/lib/seo.ts');
  assert.match(footer, /from '@\/lib\/socials'/);
  assert.match(seo, /from '\.\/socials'/);
  assert.match(seo, /sameAs: SOCIALS\.map\(\(s\) => s\.href\)/);
  assert.doesNotMatch(footer, /https?:\/\/(www\.)?(instagram|facebook|linkedin|tiktok|youtube)\.com/);
  assert.doesNotMatch(seo, /https?:\/\/(www\.)?(instagram|facebook|linkedin|tiktok|youtube)\.com/);
});

test('every footer social anchor opens in a new tab with rel noopener noreferrer and a localised name', () => {
  const footer = read('src/components/SiteFooter.tsx');
  const a = footer.slice(footer.indexOf('SOCIALS.map'));
  const anchor = a.slice(a.indexOf('<a'), a.indexOf('</a>'));
  assert.match(anchor, /target="_blank"/);
  assert.match(anchor, /rel="noopener noreferrer"/);
  assert.match(anchor, /aria-label=\{t\(`footer\.social\.\$\{s\.key\}`\)\}/);
});

test('English and Arabic name all five accounts, the brand and platform names staying Latin', () => {
  for (const loc of ['en', 'ar']) {
    const s = JSON.parse(read(`messages/${loc}.json`)).footer.social;
    assert.deepEqual(Object.keys(s), FIVE.map(([k]) => k));
    for (const [k] of FIVE) {
      const name = rows.find((r) => r[1] === k)[2];
      assert.ok(s[k].includes('QuotesDone') && s[k].includes(name), `${loc}.${k}: ${s[k]}`);
    }
  }
  assert.match(JSON.parse(read('messages/ar.json')).footer.social.instagram, /[؀-ۿ]/);
});

test('no X/Twitter link and none of the old handles anywhere in src or messages', () => {
  const files = [...walk('src'), ...walk('messages')].filter((f) => /\.(ts|tsx|json|mjs|js)$/.test(f));
  assert.ok(files.length > 20);
  for (const f of files) {
    const t = read(f);
    assert.doesNotMatch(t, /official\.quotesdone|QuotesdoneUAE|quotesdone\.UAE/i, f);
    assert.doesNotMatch(t, /https?:\/\/(www\.)?(x|twitter)\.com\//i, f);
  }
  assert.ok(!rows.some((r) => /^(x|twitter)$/i.test(r[2])));
});
