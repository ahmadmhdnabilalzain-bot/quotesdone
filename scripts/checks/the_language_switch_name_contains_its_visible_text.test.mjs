// THE LANGUAGE SWITCH'S ACCESSIBLE NAME CONTAINS ITS VISIBLE TEXT (pre-launch audit, 3 Dec 2026; WCAG 2.5.3 Label in Name).
//
//   node --test scripts/checks/the_language_switch_name_contains_its_visible_text.test.mjs
//
// src/components/LangSwitch.tsx shows t('langSwitch') ("العربية" on an English page, "English" on an Arabic one) and names the button
// with t('langSwitchLabel'). A person who speaks the visible word to a voice-control tool must hit the button, so the label has to
// contain the word. The check reads the component, so it cannot pass by editing only the strings.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

test('the button is named by langSwitchLabel and shows langSwitch', () => {
  const c = read('src/components/LangSwitch.tsx');
  assert.match(c, /aria-label=\{t\('langSwitchLabel'\)\}/);
  assert.match(c, /<span lang=\{other\}>\{t\('langSwitch'\)\}<\/span>/);
});

for (const l of ['en', 'ar']) {
  test(`${l}: langSwitchLabel contains the visible word langSwitch`, () => {
    const m = JSON.parse(read(`messages/${l}.json`));
    assert.ok(m.langSwitchLabel.includes(m.langSwitch), `"${m.langSwitchLabel}" does not contain "${m.langSwitch}"`);
  });
}
