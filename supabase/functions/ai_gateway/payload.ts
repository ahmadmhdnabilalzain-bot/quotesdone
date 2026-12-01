// ai_gateway/payload.ts — what the payload needs (capabilities) and which parameters a model supports. Moved verbatim from index.ts (9 Nov 2026).
import type { Msg } from './shared.ts';

// What the payload actually needs, read off the payload itself. A caller that has to declare
// "this has an image in it" will eventually forget to, and the failure mode is a provider error
// nobody can trace. Reading it here means vision/audio can never be mis-routed by omission.
// deno-lint-ignore no-explicit-any
export function inferCaps(msgs: Msg[], tools?: any[]): { caps: string[]; hasBinary: boolean } {
  const caps = new Set<string>();
  let hasBinary = false;
  for (const m of msgs) {
    const c = m?.content;
    if (!Array.isArray(c)) continue;
    for (const part of c) {
      const t = String((part as Record<string, unknown>)?.type || '');
      if (t === 'image_url' || t === 'image') { caps.add('vision'); hasBinary = true; }
      else if (t === 'input_audio' || t === 'audio') { caps.add('audio'); hasBinary = true; }
      else if (t === 'file') { caps.add('vision'); hasBinary = true; }  // file-parser feeds pages to the vision path
    }
  }
  if (Array.isArray(tools) && tools.length) caps.add('tools');
  return { caps: Array.from(caps), hasBinary };
}
