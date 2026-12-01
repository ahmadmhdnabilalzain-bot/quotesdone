// accountant — the free embedding (gte-small), through the one shared door (_shared/gte_embed.ts).
// Moved here verbatim from index.ts on 9 Nov 2026 (the 1,715-line index.ts split into modules, a pure move); the session it
// kept per isolate moved into gte_embed.ts on 1 Dec 2026 with every other gte-small caller (founder ledger 1756: Supabase removes
// its built-in ONNX Runtime on 7 Dec 2026, so the model is asked from the inference host).
//
// Embedding costs nothing per call and runs before any gate because a seat that cannot embed cannot search its own
// knowledge. Returns null on failure so fn_accountant_assist can fall back to its lexical bar rather than the call dying.
import { embedLineText } from '../../_shared/gte_embed.ts';

export const embed = (text: string): Promise<string | null> => embedLineText(text);
