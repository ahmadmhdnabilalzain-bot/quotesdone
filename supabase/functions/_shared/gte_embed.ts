// gte-small, ONE function for every edge caller. Seat: sales_engineer 21 Sep 2026; moved behind the inference host by
// it_engineer 1 Dec 2026 (founder ledger 1756).
//
// TWO PATHS, ONE ANSWER SHAPE (a 384-number vector, or null):
//   host     inference_embed_via = 'host' (_shared/inference_host.ts): Supabase/gte-small on the founder's inference host.
//            The path after 7 Dec 2026, when Supabase removes the ONNX Runtime built into Edge Functions.
//   built-in Supabase.ai.Session('gte-small'), the path until then. Module scope on purpose: building the session per
//            request is what killed kb_embed with WORKER_RESOURCE_LIMIT on 28 Jul. Outside the edge runtime (tests, Node)
//            there is no Supabase.ai, and this returns null: the caller reports the layer as unavailable rather than guessing.
// The four workers that used to build their own session (accountant, sales_engineer, marketing, wa_inbound/faq) call
// embedLine / embedLineText now, so there is ONE place to cut over and to delete the built-in path after the 7th.
import { embedOnHost, embedsViaHost } from './inference_host.ts';

/** The cut every gte-small text gets (ml_embed_recipe.ts TEXT_CUT is the same number for a whole row). */
const GTE_CUT = 1200;

// deno-lint-ignore no-explicit-any
let session: any = null;
async function builtIn(text: string): Promise<number[] | null> {
  try {
    // deno-lint-ignore no-explicit-any
    const ai = (globalThis as any).Supabase?.ai;
    if (!ai) return null;
    if (session === null) session = new ai.Session('gte-small');
    const v = await session.run(text, { mean_pool: true, normalize: true });
    return Array.isArray(v) ? v as number[] : null;
  } catch (_e) { return null; }
}

export async function embedLine(text: string): Promise<number[] | null> {
  const t = String(text).slice(0, GTE_CUT);
  if (await embedsViaHost()) return (await embedOnHost('gte', [t]))?.[0] ?? null;
  return await builtIn(t);
}

/** The vector as pgvector text, '[0.1,...]', which is what every RPC that takes a vector wants; null when there is none. */
export async function embedLineText(text: string): Promise<string | null> {
  const v = await embedLine(text);
  return v && v.length === 384 ? '[' + v.join(',') + ']' : null;
}
