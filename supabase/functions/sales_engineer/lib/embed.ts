// sales_engineer — the free embedding (gte-small), through the one shared door (_shared/gte_embed.ts).
// Moved here verbatim from index.ts on 9 Nov 2026 (it_engineer: the 1,214-line index.ts split into modules, a pure move); the
// lazily built session moved into gte_embed.ts on 1 Dec 2026 with every other gte-small caller (founder ledger 1756: Supabase
// removes its built-in ONNX Runtime on 7 Dec 2026, so the model is asked from the inference host).
//
// EMBEDDING IS NOT A PAID ROUTE. It runs BEFORE routing and before fn_kernel_paid_provider_gate, so a seat that cannot embed
// is not locked out of its own knowledge by a held provider. Verified 9 Sep 2026 by reading ai_gateway/index.ts:54-63.
import { embedLineText } from '../../_shared/gte_embed.ts';

export const embed = (text: string): Promise<string | null> => embedLineText(text);
