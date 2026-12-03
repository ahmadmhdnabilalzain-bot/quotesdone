// _shared/body_cap.ts - read a request body with a ceiling, so a public function never buffers what a stranger chooses to send.
// A declared Content-Length over the cap is refused before a byte is read; a body that declares nothing (chunked) is counted
// as it streams and cut off at the cap. Returns null when the body is over the cap.
export const DEFAULT_BODY_CAP = 64 * 1024;

export async function readTextCapped(req: Request, cap = DEFAULT_BODY_CAP): Promise<string | null> {
  const declared = Number(req.headers.get('content-length') ?? '');
  if (Number.isFinite(declared) && declared > cap) return null;
  if (!req.body) return '';
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > cap) { await reader.cancel().catch(() => {}); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) { all.set(c, at); at += c.byteLength; }
  return new TextDecoder().decode(all);
}
