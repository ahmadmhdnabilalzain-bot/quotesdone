// turn_clock — an intake interview turn answers inside the portal's wait, with every model step on one clock.
// Assigned: sales_engineer (the intake interview). 27 Oct 2026.
//
// MEASURED (production, read-only). agent_runs fn:inquiry_intake, 24-27 Oct 2026, 53 turns: p50 11.5 s, p95 98.5 s,
// max 130 s. The portal gives up at 30 s (CustomerPortal.tsx CALL_TIMEOUT_MS), so the slow turns reached the customer
// as an error. ai_cost_log fn inquiry_intake splits the clean single-turn cases (27 Oct 10:40, 11:15, 11:33 UTC):
//   - the interview call itself (inquiry_qualification_conversation, claude-sonnet-5.5): 5.0-7.0 s;
//   - then think() for the exact-spec reading (statedSpecs): a plan (routine_employee_reasoning, gpt-6-luna-pro)
//     of 20.0-33.8 s, and one or two answer passes (customer_communication, gpt-6-luna-pro, ~51k prompt tokens) of
//     38.3-47.4 s each. 88.8 s, 120.4 s and 130.0 s in all.
// Over the 3 days: the plan p50 20.0 s / p95 29.8 s, the answer pass p50 25.3 s / p95 41.9 s. Nothing bounded the turn:
// the main call's fetch had no timeout, think() ran unclocked, and the held reply had its own 40 s.
//
// THE RULE. A turn has ONE clock, TURN_BUDGET_MS from the moment the request arrives. The interview call is given what
// is left; every later model step (the exact-spec reading, the trade reasoning, the held reply) starts only with at
// least MIN_STEP_MS left and is cut at the clock, keeping RESERVE_MS for the save. A step that does not finish fills
// nothing: a spec it would have read is simply asked (the exact-specs-or-held gate in index.ts is unchanged), a held
// reply falls back to the open questions listed by code (slots.ts heldReply). So the clock can only make a turn ASK,
// never let a spec through.
// prevented by: inquiry_intake/turn_clock.test.ts (and _shared/think.ts withDeadline, tested there too)
//
// ALL EFFORT IS HIGH, SO THE CLOCK IS LONGER (it_engineer/sales_engineer, 1 Dec 2026; founder ledger 1747: "all efforts need to be on
// High whatever is the model", and on the interview: "lower effort = blind answers", "its ok for a customer to wait few more
// seconds but get a correct reply"). The effort is not the lever; the wait is. MEASURED (production llm_attempt, fn inquiry_intake,
// 1 Dec 2026 02:43-03:25 UTC, the first 28 attempts at high, claude-sonnet-5.5, read-only):
//   - the interview call (inquiry_qualification_conversation): 12 answered, p50 17.6 s, p95 18.7 s, max 19.2 s, 1,768-3,364 output tokens
//     (mostly thinking) at 148-164 tokens/s; 4 of 16 cut by the gateway's wall at 20.6-21.2 s ("gateway_wall: aborted after 21170 ms
//     at the budget the caller declared"), so a quarter of turns ran past what the clock allowed and their true time is unknown;
//   - the exact-spec reading, which runs alongside the interview call (customer_communication): 10 answered, p50 18.5 s, p95 19.7 s,
//     max 19.8 s, 2,035-2,683 tokens at 116-140 tokens/s; 2 of 12 cut at 21.0-21.3 s (the 21.5 s the 24 s turn gave it);
//   - before (turn_clock.ts header, 9-12 Nov, medium): p50 8.4 s, p95 11.4 s, max 16.4 s.
// The gateway's wall is the declared wait less 3 s, and the call starts a few tenths into the turn, so a call declared 24.7 s was cut at
// 20.6-21.3 s: the real attempt time is the end less about 3.5 s. The cut calls were above 21 s, at about 150 tokens/s over 3,100
// tokens; the answers that finished reach 3,364. A 50 s end therefore gives a call about 46 s: 6,900 tokens at 150 tokens/s (twice the
// largest answer seen) and 5,300 at the reading's slowest 116. The customer typically waits 13-20 s; 50 s is the ceiling that stops a
// long thought being thrown away, not the usual wait.
// NOT MEASURED: a turn that runs the held reply, the voice or a guard rewrite AFTER the interview call (none of the 28 attempts did:
// the customer_communication rows are the exact-spec reading, beside the interview call, not a reply). One such reply at high is
// expected near 18-20 s, so interview + held reply is about 40 s, inside 50 s; a third serial step is cut at the end and answers as a
// model that did not answer does (the open questions, listed by code).
// SO: the turn's one end (REPLY_END_MS, the interview call's MODEL_WAIT_MS) is 50 s; the turn budget 48 s (a reading's deadline is
// 45.5 s, about 41.5 s of real call: twice its measured p95 and max); a reply step keeps at least 20 s (the reading-class call at high
// takes 17-20 s, so REPLY_MIN_MS 15 s would have cut it); the portal waits 70 s for an intake turn (src/components/me/api.ts
// INTAKE_TURN_TIMEOUT_MS); the edge wall is about 150 s and the gateway accepts any declared budget (ai_gateway/handle.ts: wall =
// declared - 3 s, no upper cap).
// prevented by: inquiry_intake/turn_clock.test.ts, scripts/checks/the_intake_turn_answers_inside_the_portals_wait.test.mjs
// MIN_STEP_MS: a model step does not start with less than this left; its answer could not arrive in time.
import { MIN_STEP_MS } from '../_shared/think.ts';
export { MIN_STEP_MS };

/** The whole turn, from the request arriving to the response. The portal waits 70 s for an intake turn (was 30 s with a 24 s budget). */
export const TURN_BUDGET_MS = 48_000;
// THE MODEL WRITES EVERY REPLY (founder ruling, 27 Oct 2026: "the engineer and customer support never replies without
// llm unless the server of open router is down"). The clock may skip or cut a step whose answer is NOT a reply (the
// exact-spec reading, the supplier count). It never turns a reply-writing call into code text because time ran short:
//   - the interview call waits up to MODEL_WAIT_MS (inside the portal's wait), not TURN_BUDGET_MS;
//   - the held reply and a guard rewrite get at least REPLY_MIN_MS, but never past REPLY_END_MS (12 Nov 2026, below).
// Code text is used only when the model call itself fails.
// ONE END FOR THE WHOLE TURN (the 12 Nov 2026 numbers in this paragraph - 25 s, 30 s, 15 s - are history, replaced 1 Dec 2026 above; the shape holds)
// (it_engineer, 12 Nov 2026; founder ledger 1642; review of the effort fix, finding 4). Each reply-
// writing step had at least REPLY_MIN_MS from wherever it started, so steps in series could pass the portal's 30 s: the
// interview call (p50 8.4 s, p95 11.4 s, max 16.4 s, inquiry_qualification_conversation, 9-12 Nov) and then the held reply
// (p50 9.7 s, p95 15.8 s answered; 16 of 38 cut at 16.7-17.1 s) made turns of 26-29 s (agent_runs inquiry_intake, 10-12 Nov),
// a voice step or a guard rewrite after them more. Every model step of a turn now ends by REPLY_END_MS from the request, and
// the interview call's own end (MODEL_WAIT_MS) is the same line. 25 s, not 27 (second review, 12 Nov 2026): the gateway answers
// a cut call about 2 s after its timeout (production: 15 s held-reply steps ended at 16.7-17.1 s, 9-12 Nov; replay
// evalheldb26f2d3d: 16.2-16.8 s), so a step cut at 25 s returns by about 27 s, and with the save (under 0.1 s) the response
// leaves by about 27 s, 3 s inside the portal's 30 s, whatever ran. REPLY_MIN_MS still applies below that line, so a reply after an interview call that ended by
// 10 s (p50 8.4 s) keeps its full 15 s; after a slower one it gets what is left of the 25 s. A reply step cut at the line answers as a model that did not answer does (slots.ts: the open questions,
// listed from the request's state, which never asks what the conversation answered).
// prevented by: inquiry_intake/turn_clock.test.ts ("every step of a turn ends by one deadline")
export const REPLY_END_MS = 50_000;
/** How long the interview call may take, from the request: the turn's one end (REPLY_END_MS), never cut by the turn budget. */
export const MODEL_WAIT_MS = REPLY_END_MS;
/** A reply-writing call always gets at least this long, whatever the turn budget says (at high a reply-class call took 17-20 s, 1 Dec 2026; at medium the held reply p95 was 8 s). */
export const REPLY_MIN_MS = 20_000;
/** Kept back for the save, the QA log and the response after the last model step. */
export const RESERVE_MS = 2_500;

export class TurnClock {
  readonly t0: number;
  readonly laps: Record<string, number> = {};
  constructor(t0 = Date.now(), private readonly budgetMs = TURN_BUDGET_MS, private readonly now: () => number = Date.now) { this.t0 = t0; }
  /** Milliseconds since the request arrived, recorded under `name` (the response's `timing`, agent_runs counts.laps). */
  lap(name: string): number { const ms = this.now() - this.t0; this.laps[name] = ms; return ms; }
  /** The epoch ms by which a model step must be done, keeping `reserve` for what follows it. */
  deadline(reserve = RESERVE_MS): number { return this.t0 + this.budgetMs - reserve; }
  /** The interview call's deadline: MODEL_WAIT_MS from the request (a reply is never cut short by the turn budget). */
  modelDeadline(): number { return this.t0 + MODEL_WAIT_MS; }
  /** A reply-writing step's deadline: the turn's, given at least `minMs` from now, and never past REPLY_END_MS from the request. */
  replyDeadline(minMs = REPLY_MIN_MS): number { return Math.min(this.t0 + REPLY_END_MS, Math.max(this.deadline(), this.now() + minMs)); }
  /** Milliseconds a model step may still take. */
  left(reserve = RESERVE_MS): number { return this.deadline(reserve) - this.now(); }
  /** Whether a model step may start now. */
  canStart(reserve = RESERVE_MS, min = MIN_STEP_MS): boolean { return this.left(reserve) >= min; }
}

/** Whether `p` settled within `ms`. The timer is always cleared; `p` is never cancelled (its writes land where they land). */
export async function within(p: Promise<unknown>, ms: number): Promise<boolean> {
  let t: ReturnType<typeof setTimeout> | undefined;
  const timer = new Promise<boolean>((r) => { t = setTimeout(() => r(false), Math.max(0, ms)); });
  try { return await Promise.race([p.then(() => true, () => true), timer]); } finally { clearTimeout(t); }
}

/** A value read once per warm worker and kept `ttlMs`; a read that failed or came back empty is not kept. */
export function keptFor<T>(ttlMs: number, load: () => Promise<T[]>, now: () => number = Date.now): () => Promise<T[]> {
  let kept: { at: number; p: Promise<T[]> } | null = null;
  return () => {
    if (kept && now() - kept.at < ttlMs) return kept.p;
    const p: Promise<T[]> = load().then((v) => { if (!v.length && kept?.p === p) kept = null; return v; },
      () => { if (kept?.p === p) kept = null; return [] as T[]; });
    kept = { at: now(), p };
    return p;
  };
}

/** A turn id from the portal: short, plain, or nothing. */
export function turnIdOf(v: unknown): string | null {
  const s = typeof v === 'string' ? v.trim() : '';
  return /^[A-Za-z0-9_-]{6,64}$/.test(s) ? s : null;
}

/**
 * The customer's message goes into the conversation ONCE, even when the portal retries a turn it stopped waiting for.
 * A retry carries the same turn_id. If the server already recorded that message and answered it (the first attempt
 * landed after the portal gave up), nothing is added: 'landed' tells the caller to return the reply it stored
 * (storedReply), because answering again would read the same words as the answer to the NEXT question. A turn_id that
 * is not the latest message changes nothing ('none'). Otherwise the message is added ('added').
 */
export function placeUserTurn(turns: any[], text: string, turnId: string | null): 'added' | 'landed' | 'none' {
  if (!text) return 'none';
  if (turnId) {
    let lastUser = -1;
    for (let i = turns.length - 1; i >= 0; i--) if (turns[i] && turns[i].role === 'user') { lastUser = i; break; }
    if (lastUser >= 0 && turns[lastUser].turn_id === turnId && turns.slice(lastUser + 1).some((t) => t && t.role === 'assistant')) return 'landed';
    if (turns.some((t) => t && t.role === 'user' && t.turn_id === turnId)) return 'none';
  }
  turns.push(turnId ? { role: 'user', text, turn_id: turnId } : { role: 'user', text });
  return 'added';
}

/** What a landed turn answered, from the row it saved: the reply after the latest message and the state stamped on it. */
export function storedReply(row: { id: string; status?: string | null; category?: string | null; readiness?: number | null; missing?: unknown; brief?: any; turns?: any[] }) {
  const turns = Array.isArray(row.turns) ? row.turns : [];
  let a: any = null;
  for (let i = turns.length - 1; i >= 0; i--) if (turns[i] && turns[i].role === 'assistant') { a = turns[i]; break; }
  const s = (a && a.slots) || {};
  const r = (s.reply && typeof s.reply === 'object') ? s.reply : {};
  const status = String(row.status || s.status || 'needs_info');
  const next = r.next_question && typeof r.next_question === 'object' ? r.next_question : null;
  const remaining = Array.isArray(r.remaining_questions) ? r.remaining_questions : (Array.isArray(row.missing) ? row.missing : []);
  return {
    ok: true, replayed: true, intake_id: row.id, status, category: row.category ?? null,
    assistant_message: String(a?.text || ''), next_question: next,
    questions: next ? [String(next.text || '')] : remaining.slice(0, 4), remaining_questions: status === 'ready' ? [] : remaining,
    missing_keys: Array.isArray(s.missing_keys) ? s.missing_keys : [],
    readiness: r.readiness ?? null, readiness_score: Number(row.readiness) || 0,
    brief: status === 'ready' ? (row.brief ?? null) : null,
  };
}
