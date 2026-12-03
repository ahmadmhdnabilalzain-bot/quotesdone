// THE SUPPLIER PORTAL OFFERS ONLY ITS FINISHED THEME (12 Nov 2026, customer_support; founder ruling 1645, browser perfection walk of
// supplier registration, finding H6). The light theme was one tap away and remembered (qd-theme=light): tab labels 1.25:1 contrast,
// links 1.5:1, the sign-in e-mail box a dark block. Local render after the fix with qd-theme=light stored: data-theme dark, no toggle,
// tab labels 9.3:1. The theme code stayed behind THEME_CHOICE for when the light palette was finished.
// 3 Dec 2026: paper is now the default ground of every page, light is the finished palette and dark is the
// supplier's own choice, so the guard now asserts the new state instead of the unfinished one.
//   node --test scripts/checks/the_supplier_portal_offers_only_its_finished_theme.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('../../src/components/portal/SupplierPortal.tsx', import.meta.url), 'utf8');

test('paper is the default, the toggle is rendered and a stored choice is read, because both palettes are finished (3 Dec 2026)', () => {
  assert.match(SRC, /^const THEME_CHOICE = true;$/m, 'the theme choice is off: with it off a stored dark preference is silently ignored');
  assert.match(SRC, /\{THEME_CHOICE && \(<>\n\s*<Button variant="outline" size="sm" onClick=\{swapTheme\}/, 'the theme toggle renders unconditionally');
  assert.match(SRC, /if \(THEME_CHOICE && \(th === 'light' \|\| th === 'dark'\)\) setTheme\(th\)/, 'a stored qd-theme is not honoured');
  assert.match(SRC, /const \[theme, setTheme\] = useState\('light'\);/, 'the portal does not open on paper');
});

test('every theme the portal offers has a palette in globals.css', () => {
  const css = readFileSync(new URL('../../src/app/globals.css', import.meta.url), 'utf8');
  assert.match(css, /\.osx\{\n\s*--background:210 20% 96%/, 'the default .osx palette is not paper');
  assert.match(css, /\.osx\[data-theme="dark"\]\{/, 'the dark choice has no palette');
});
