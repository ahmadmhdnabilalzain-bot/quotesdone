// EVERY PAID-INFERENCE CALL GOES THROUGH THE GATEWAY, OR THIS TEST NAMES THE ONE THAT DOES NOT.
//
//   node --test scripts/checks/no_edge_function_calls_a_provider_directly.test.mjs
//
// PD-PROV-004 sat as a PERMANENT_EXEMPTION with the reason "the subject is outside the database:
// it is a CI repository scan over supabase/functions". That is true of the SUBJECT and it was never
// a reason not to test -- it is a description of the test that had not been written. The nearest
// existing check, scripts/checks/llm_gateway_credential.test.mjs, asserts about
// supabase/functions/_shared/llm.ts and its importers, which is the GATEWAY MODULE. Nothing
// anywhere refused a function that skipped it.
//
// WHAT THE SCAN FOUND WHEN IT WAS FIRST RUN, 24 Aug 2026 -- and this is a real finding, not a
// clean sheet:
//
//   ai_gateway      INFERENCE   the gateway itself; this is the door
//   resend_inbound  INFERENCE   POSTs openrouter.ai/api/v1/chat/completions directly, with the
//                               reason in its own comment: "NOT migrated to ai_gateway: this call
//                               attaches image content ... and the gateway does not proxy image
//                               payloads yet"
//   designer        INFERENCE   POSTs api.openai.com/v1/images/generations directly. K12 gated it
//                               after the 16 Aug audit found it ungated, because a search for
//                               "openrouter" never reached a different host -- but gated is not
//                               the same as routed through the gateway
//   ai_health       METADATA    GETs /api/v1/key -- a liveness probe, not inference, and it already
//                               consults the hold before calling
//   cost_snapshot   METADATA    GETs /api/v1/credits -- the billing balance, not inference, gated
//                               on paidOk
//
// So TWO functions perform paid inference through a direct provider client. Both are gated, so
// under the founder's hold neither spends; the architectural control -- all inference through one
// door -- is nonetheless not enforced by anything. That is the finding, and it is recorded rather
// than smoothed over.
//
// THE REGISTER IS A RATCHET, NOT AN AMNESTY. Each of the five is named below with its kind and the
// reason it is there. A SIXTH file, or a change of kind on an existing one -- METADATA becoming
// INFERENCE -- turns this red. That is the shape this estate uses for a known, owned, disclosed
// exception (scripts/checks/kernel-boards.json), and it is the only shape that lets a real finding
// be carried without it silently becoming the new normal.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'supabase/functions';

// Hosts that serve PAID INFERENCE. A host that only serves metadata still counts as a direct
// provider client -- it is classified, not excused.
const HOSTS = [
  'openrouter.ai', 'api.openai.com', 'api.anthropic.com',
  'generativelanguage.googleapis.com', 'api.mistral.ai', 'api.cohere.ai',
  'api.groq.com', 'api.deepseek.com', 'api.together.xyz', 'api.x.ai',
];

// Paths that mean INFERENCE rather than metadata. Anything not on this list that still reaches a
// provider host in a fetch() is classified INFERENCE too -- unknown is treated as the dangerous
// case, never as the safe one.
const METADATA_PATHS = ['/api/v1/key', '/api/v1/credits', '/api/v1/models'];

// The register: file -> { kind, why }. Nothing else may reach a provider host.
const REGISTER = {
  'ai_gateway': { kind: 'INFERENCE', why: 'the gateway itself — this is the single door every other function is supposed to use' },
  // resend_inbound left this register on 6 Sep 2026 (MASTER_PLAN A6): its classifier now goes through
  // _shared/llm.ts with a `messages` array, image parts included — the gateway had accepted those
  // since 11 Aug and the comment that kept the direct POST alive was stale.
  //
  // AND ON 8 SEP 2026 THE OTHER THREE LEFT BY DELETION, not by migration. designer (image
  // generation on api.openai.com), ai_health (/api/v1/key liveness) and cost_snapshot
  // (/api/v1/credits balance) were deleted under the founder's rule that a function belonging to
  // neither the CEO, the customer-support agent nor the website does not exist.
  //
  // Their entries come out because this check demands it in as many words — "a register entry for a
  // bypass that no longer exists is a reason nobody re-read". A register listing three absent files
  // is how the next person concludes a bypass was approved when it was actually buried.
  //
  // The ratchet turned the right way on 8 Sep: one entry, the door itself.
  //
  // IT TURNED BACK ONE NOTCH ON 9 SEP 2026 (resilience_ping, METADATA: it read the OpenRouter account meter at
  // /api/v1/credits and /api/v1/key so the accountant could book the daily OpenRouter spend) AND FORWARD AGAIN ON
  // 1 DEC 2026, when the OpenRouter account was cancelled (founder ledger 1745, PR #2095 "remove OpenRouter from the
  // code"): the meter step left resilience_ping/ticks/accountant.ts and the heartbeat, so resilience_ping reaches no
  // provider host and its entry comes out, as this check demands of a bypass that no longer exists.
  //
  // THE DOOR ITSELF MOVED HOST THE SAME DAY. ai_gateway now POSTs api.anthropic.com/v1/messages from
  // ai_gateway/anthropic_direct.ts, through a constant (ANTHROPIC_URL) passed to an injectable fetch
  // ("(i.f ?? fetch)(ANTHROPIC_URL, ..."). The scan below only saw a URL LITERAL inside fetch(, so it reported the
  // gateway as reaching no provider at all — a blind spot that would have hidden ANY function calling a provider
  // through a named constant. The scan now resolves constants (see providerConstants / callsIn), so the gateway is seen
  // again and stays the one registered door.
};

function walk(dir) {
  const out = [];
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (/\.(ts|js|tsx|mjs)$/.test(e)) out.push(p);
  }
  return out;
}

// A HOST NAMED IN A COMMENT OR A MESSAGE BODY IS NOT A CALL. cost_snapshot puts
// "Top up at https://openrouter.ai/credits" into an alert a human reads; designer's comment
// explains why a grep for "openrouter" missed it. Counting those as bypasses would make the check
// cry wolf, and a check nobody believes is worse than no check. Only a host that reaches a fetch() call
// counts.
//
// THREE SHAPES REACH fetch() (1 Dec 2026). A literal URL (fetch('https://host/...')); a NAMED CONSTANT holding the URL
// (const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages'; fetch(ANTHROPIC_URL, ...)), defined in any file of
// the same function folder or in _shared/; and that constant inside a template (fetch(`${BASE}/v1/...`)). The callee may
// be fetch itself or an injectable that falls back to it ("(i.f ?? fetch)(...)"), so a callee ending in "fetch)" counts.
// Before 1 Dec only the first shape was seen, and the gateway's own Anthropic call was invisible to this check.
const CONST_RE = /(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::\s*[\w<>[\]|]+\s*)?=\s*[`'"]([^`'"]+)[`'"]/g;
export function providerConstants(src) {
  const out = new Map();
  for (const m of src.matchAll(CONST_RE)) if (HOSTS.some((h) => m[2].includes(h))) out.set(m[1], m[2]);
  return out;
}

const CALLEE = String.raw`fetch\s*\)?\s*\(\s*`;
export function callsIn(src, consts = new Map()) {
  const urls = [];
  for (const m of src.matchAll(new RegExp(CALLEE + '[`\'"]([^`\'"]+)[`\'"]', 'g'))) {
    // a template's leading ${NAME} is resolved; any other literal is taken as written
    const t = /^\$\{\s*([A-Za-z_$][\w$]*)\s*\}/.exec(m[1]);
    urls.push(t && consts.has(t[1]) ? consts.get(t[1]) + m[1].slice(t[0].length) : m[1]);
  }
  for (const m of src.matchAll(new RegExp(CALLEE + '([A-Za-z_$][\\w$]*)\\s*[,)]', 'g'))) {
    if (consts.has(m[1])) urls.push(consts.get(m[1]));
  }
  const hits = [];
  for (const url of urls) {
    const host = HOSTS.find(h => url.includes(h));
    if (!host) continue;
    const metadata = METADATA_PATHS.some(p => url.includes(p));
    hits.push({ url, host, kind: metadata ? 'METADATA' : 'INFERENCE' });
  }
  return hits;
}

test('no edge function reaches a paid provider except the gateway and the disclosed bypasses', () => {
  const found = new Map();   // function name -> Set of kinds
  const files = walk(ROOT);
  const fnOf = (file) => file.split(/[\\/]/)[2];      // supabase/functions/<name>/...
  // A URL constant is resolved within its own function folder, or from _shared/ (which any function may import).
  const constsOf = new Map();
  for (const file of files) {
    const fn = fnOf(file);
    if (!constsOf.has(fn)) constsOf.set(fn, new Map());
    for (const [k, v] of providerConstants(readFileSync(file, 'utf8'))) constsOf.get(fn).set(k, v);
  }
  const shared = constsOf.get('_shared') || new Map();
  for (const file of files) {
    const fn = fnOf(file);
    const hits = callsIn(readFileSync(file, 'utf8'), new Map([...shared, ...constsOf.get(fn)]));
    if (!hits.length) continue;
    if (!found.has(fn)) found.set(fn, new Set());
    for (const h of hits) found.get(fn).add(h.kind);
  }

  const problems = [];
  for (const [fn, kinds] of found) {
    const reg = REGISTER[fn];
    if (!reg) {
      problems.push(`${fn} reaches a paid provider host directly and is NOT in the register. `
        + `Route it through supabase/functions/_shared/llm.ts, or add it here with the reason it `
        + `cannot be — a bypass nobody wrote down is the one that spends money quietly.`);
      continue;
    }
    // A METADATA entry that starts doing inference is a change of kind and must be re-decided.
    if (kinds.has('INFERENCE') && reg.kind !== 'INFERENCE') {
      problems.push(`${fn} is registered ${reg.kind} but now makes an INFERENCE call. `
        + `That is a different fact from the one that was approved.`);
    }
  }
  for (const fn of Object.keys(REGISTER)) {
    if (!found.has(fn)) {
      problems.push(`${fn} is in the register but no longer reaches a provider host. `
        + `Remove it — a register entry for a bypass that no longer exists is a reason nobody re-read.`);
    }
  }

  assert.deepEqual(problems, [], '\n  ' + problems.join('\n  ') + '\n');
});

test('there is no disclosed inference bypass left — every paid call goes through the door', () => {
  const inference = Object.entries(REGISTER)
    .filter(([fn, r]) => r.kind === 'INFERENCE' && fn !== 'ai_gateway')
    .map(([fn]) => fn).sort();
  // THE RATCHET. This is the number the founder is owed: how many paid-inference calls do not go
  // through the one door. It was 2 until 6 Sep 2026; resend_inbound now goes through the gateway,
  // so it was 1 (designer — an image-generation host the gateway does not front), and it is 0 from
  // 8 Sep 2026, when designer was deleted. A FIRST one is a regression from here, even if it is
  // added to the register above: the assertion is on the SET, so growing it fails whatever the
  // reason given. That is the point of a ratchet.
  assert.deepEqual(inference, [],
    'the set of edge functions doing paid inference outside the gateway changed. That is an '
    + 'architectural change, not a refactor: say so out loud and record why.');
});

// BITES (1 Dec 2026): each shape that reaches fetch() is seen, and a host that only appears in prose is not.
test('BITES: a provider URL reaches fetch as a literal, a constant, an injectable fetch and a template, and prose is ignored', () => {
  const consts = providerConstants("export const ANTHROPIC_URL = 'https://api.anthropic.com/v1/messages';\nconst BASE = 'https://api.openai.com';");
  assert.deepEqual([...consts.keys()].sort(), ['ANTHROPIC_URL', 'BASE']);
  const kinds = (src) => callsIn(src, consts).map((h) => h.host + ' ' + h.kind);
  assert.deepEqual(kinds("await fetch('https://openrouter.ai/api/v1/chat/completions', {})"), ['openrouter.ai INFERENCE']);
  assert.deepEqual(kinds('await fetch(ANTHROPIC_URL, { method: "POST" })'), ['api.anthropic.com INFERENCE']);
  assert.deepEqual(kinds('r = await (i.f ?? fetch)(ANTHROPIC_URL, {'), ['api.anthropic.com INFERENCE']);
  assert.deepEqual(kinds('await fetch(`${BASE}/v1/images/generations`, {})'), ['api.openai.com INFERENCE']);
  assert.deepEqual(kinds("await fetch('https://openrouter.ai/api/v1/credits')"), ['openrouter.ai METADATA']);
  assert.deepEqual(kinds("// see https://api.anthropic.com/v1/messages\nconst msg = 'Top up at https://openrouter.ai/credits';\nif (u.hostname === 'api.anthropic.com') {}"), []);
  assert.deepEqual(kinds('await fetch(OTHER_URL, {})'), [], 'an unresolved name is not a provider call');
});
