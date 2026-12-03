// THE SUPPLIER PORTAL OFFERS ONLY ITS FINISHED THEME (12 Nov 2026, customer_support; founder ruling 1645, browser perfection walk of
// supplier registration, finding H6). The light theme was one tap away and remembered (qd-theme=light): tab labels 1.25:1 contrast,
// links 1.5:1, the sign-in e-mail box a dark block. Local render after the fix with qd-theme=light stored: data-theme dark, no toggle,
// tab labels 9.3:1. The theme code stayed behind THEME_CHOICE for when the light palette was finished.
// 3 Dec 2026: paper is the ground of every page and the one theme a supplier sees; the guard keeps a single
// finished theme and only the values that legitimately moved changed (default 'dark' -> 'light').
//   node --test scripts/checks/the_supplier_portal_offers_only_its_finished_theme.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const SRC = readFileSync(new URL('../../src/components/portal/SupplierPortal.tsx', import.meta.url), 'utf8');

test('the toggle is not rendered and a stored preference is not read while THEME_CHOICE is false; the portal opens on paper', () => {
  assert.match(SRC, /^const THEME_CHOICE = false;$/m, 'a second theme is offered to suppliers: that is a product decision, not a side effect of a restyle');
  assert.match(SRC, /\{THEME_CHOICE && \(<>\n\s*<Button variant="outline" size="sm" onClick=\{swapTheme\}/, 'the theme toggle renders unconditionally');
  assert.match(SRC, /if \(THEME_CHOICE && \(th === 'light' \|\| th === 'dark'\)\) setTheme\(th\)/, 'a stored qd-theme is honoured');
  assert.match(SRC, /const \[theme, setTheme\] = useState\('light'\);/, 'the portal does not open on paper');
});

test('the one theme a supplier sees has a palette: the default .osx palette is paper', () => {
  const css = readFileSync(new URL('../../src/app/globals.css', import.meta.url), 'utf8');
  assert.match(css, /\.osx\{\n\s*--background:210 20% 96%/, 'the default .osx palette is not paper');
});
