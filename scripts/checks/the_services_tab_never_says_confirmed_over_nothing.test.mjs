// THE SERVICES TAB NEVER SAYS "CONFIRMED" OVER AN EMPTY LIST. Agent: sup-r5. 3 Dec 2026, round-5 review item V3.
// The supplier portal's check screen read "Your services are confirmed. Requests that match them reach you in Inquiries." directly above
// "Nothing ticked yet." and the bar's "Tick at least one service": its title, lead and button read the stored confirmation flag alone.
// The status is now servicesStatusLine(held, confirmed) in servicesRead.ts (pure; Node strips its types on import), and the screen's
// confirmed title, lead and Update label are reached only through it. No network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { servicesStatusLine } = await import(new URL('../../src/components/portal/supplier/servicesRead.ts', import.meta.url).href);

test('zero services held is never "confirmed", whatever the stored flag says', () => {
  for (const confirmed of [true, false]) {
    for (const held of [0, -1, NaN, undefined, null]) assert.equal(servicesStatusLine(held, confirmed), 'empty', `held=${held} confirmed=${confirmed}`);
  }
});

test('a held list is confirmed only when the flag is true, else pending', () => {
  assert.equal(servicesStatusLine(1, true), 'confirmed');
  assert.equal(servicesStatusLine(5, true), 'confirmed');
  assert.equal(servicesStatusLine(1, false), 'pending');
  assert.equal(servicesStatusLine(3, 'yes'), 'pending', 'only a real true confirms');
});

test('the check screen reaches its confirmed title, lead and Update label only through servicesStatusLine', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/portal/supplier/ServicesTab.tsx'), 'utf8');
  const code = src.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  assert.match(code, /const isConfirmed = servicesStatusLine\(statedKeys\.length \+ rwOwnWords\.length, d\.confirmed\) === 'confirmed'/,
    'isConfirmed is derived from the services on his list and the flag');
  for (const k of ['confirmed_lead', 'confirmed_title', 'update']) {
    const uses = [...code.matchAll(new RegExp(`([\\w.!]+)\\s*\\?\\s*F\\.${k}\\b`, 'g'))].map((m) => m[1]);
    assert.ok(uses.length > 0, `F.${k} is still shown somewhere`);
    assert.deepEqual([...new Set(uses)], ['isConfirmed'], `F.${k} must be gated by isConfirmed, found: ${uses.join(', ')}`);
  }
});
