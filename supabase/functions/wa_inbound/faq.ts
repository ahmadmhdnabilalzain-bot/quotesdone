// faq.ts - the approved FAQ as wa_inbound reads it: the question embedding and the
// lexical retrieval that grounds the reply. Moved out of index.ts unchanged (9 Nov 2026, customer_support).
import { admin } from './shared.ts';
import { embedLineText } from '../_shared/gte_embed.ts';

// THE QUESTION IS UNDERSTOOD, NOT ONLY MATCHED (instruction 763). Measured 22 Sep 2026: wa_inbound
// called fn_faq_answer(p_text) with no embedding, so WhatsApp answered only when the stemmed words
// lined up. The site assistant's path (ai_gateway try_faq) passes a gte-small vector. This is the same
// model, asked through _shared/gte_embed.ts (the inference host after 7 Dec 2026, founder ledger 1756).
// If it fails the vector is null and fn_faq_answer answers by keyword alone, exactly as before.
export const embedQuestion = (text: string): Promise<string | null> => embedLineText(text);
// The cosine floor for a CORROBORATED semantic answer. fn_faq_answer only accepts a neighbour that
// also shares the asker's own words (see the_whatsapp_menu_answers_like_a_senior_member_of_staff.sql);
// measured 22 Sep: "how much do you charge" -> "What are the platform fees?" at 0.8516, while the
// unrelated "what is the weather in paris" peaks at 0.7148 over the whole FAQ.
export const FAQ_MIN_SIMILARITY = 0.84;
function tok(s: string): string[] { return (String(s || '').toLowerCase().match(/[a-z0-9؀-ۿ]{3,}/g) || []); }

export async function retrieveFaq(q: string): Promise<{ ctx: string; ids: number[] }> {
  const { data } = await admin.from('company_faq').select('id,question,answer,tags').eq('status', 'approved').eq('public', true);
  const qt = tok(q);
  const scored = (data || []).map((f: any) => { const hay = tok(f.question + ' ' + f.answer + ' ' + ((f.tags || []).join(' '))); let sc = 0; for (const t of qt) if (hay.includes(t)) sc++; return { f, sc }; })
    .sort((a, b) => b.sc - a.sc).slice(0, 8).filter((x) => x.sc > 0);
  return { ctx: scored.map((x: any) => `Q: ${x.f.question}\nA: ${x.f.answer}`).join('\n\n'), ids: scored.map((x: any) => x.f.id) };
}
