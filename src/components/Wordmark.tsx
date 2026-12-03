import { cn } from '@/lib/utils';

/**
 * The QuotesDone logo: the word alone, "Quotes" bold and "Done" light, in the heading face. No
 * ring, no check mark, no monogram (founder, 3 Dec 2026). It takes its size and colour from the
 * element around it, so the header, the footer and the portals set it the same way.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('font-head tracking-tight', className)}>
      <span className="font-bold">Quotes<span className="font-light">Done</span></span>
    </span>
  );
}
