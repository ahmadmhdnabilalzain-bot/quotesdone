// WHICH REQUEST STATUSES ARE THE END OF A REQUEST — the portal's copy of supabase/functions/_shared/request_closed.ts
// (sales_engineer, customer-journey audit 10 Nov 2026). The database closes a request as completed, closed, cancelled,
// expired (reached no supplier in 14 days; the customer is e-mailed "We have closed your request") or lost. The portal
// knew three of them, so an expired request read "Matching" with a Cancel button, an open question box and the
// add-missing-specs form. scripts/checks/one_list_says_a_request_is_closed.test.mjs holds this list equal to the edge
// functions' and to the SQL's.
export const CLOSED_REQUEST_STATUSES = ['completed', 'closed', 'cancelled', 'expired', 'lost'] as const;

/** True when the request's status is the end of it. */
export const isClosedRequest = (status: unknown): boolean =>
  (CLOSED_REQUEST_STATUSES as readonly string[]).includes(String(status ?? ''));

// The stages the request lifecycle writes when a request has ended (format.ts stateOf reads the same three as "closed").
const CLOSED_PIPELINE_STAGES = ['cancelled', 'lost', 'closed'];

/** The request fields offersRepeat reads, exactly as customer_api my_inquiries serves them. */
export type RepeatableRequest = { status?: unknown; pipeline_stage?: unknown; can_repeat?: boolean | null };

/**
 * Whether the card offers "Request again". Only on a request that has ENDED — completed, closed, cancelled, expired or lost
 * by its status, or cancelled, lost or closed by the lifecycle's stage — and only when the repeat door would build the copy
 * (can_repeat, customer_api repeat.ts canRepeat; a server that predates it sends nothing). Lead review round 4 (R4): the
 * link sat above the progress tracker on requests still collecting quotes ("Quotes in", "Matching"), where it offered to
 * post a second copy of a request that is still running.
 */
export const offersRepeat = (inq: RepeatableRequest | null | undefined): boolean =>
  !!inq && inq.can_repeat !== false
  && (isClosedRequest(inq.status) || CLOSED_PIPELINE_STAGES.includes(String(inq.pipeline_stage ?? '')));
