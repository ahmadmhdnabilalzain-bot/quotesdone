// Pre-launch audit, 3 Dec 2026. (1) The footer's social icon links are touch targets: 44 x 44 px (h-11 w-11), the WCAG 2.2 / Apple HIG
// minimum, not 40. (2) The blog's published date is formatted in Dubai time, as the complaint status page does, so a post dated
// late in the Dubai evening does not read as the day before for a visitor whose browser or server runs on UTC.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

test('the footer social links are 44 x 44 px touch targets', () => {
  const src = read('src/components/SiteFooter.tsx');
  const anchor = src.slice(src.indexOf('SOCIALS.map'), src.indexOf('</svg>', src.indexOf('SOCIALS.map')));
  assert.match(anchor, /\bh-11 w-11\b/, 'the social link is not h-11 w-11');
  assert.doesNotMatch(anchor, /\bh-10 w-10\b/, 'the social link is still 40 px');
});

test('the blog date is formatted in Asia/Dubai time', () => {
  const src = read('src/components/BlogPost.tsx');
  const fmt = src.slice(src.indexOf('const fmt'), src.indexOf('export async function BlogPost'));
  assert.match(fmt, /timeZone: 'Asia\/Dubai'/, 'the date is formatted in the reader\'s zone');
});
