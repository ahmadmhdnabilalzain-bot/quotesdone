// THE CUSTOMER'S NAME, SEALED — one drawing for the whole supplier portal (3 Dec 2026, review of the supplier captures).
//
// The hatched bar alone stood where a name would be, and on the sign-in hero, in an open inquiry and beside a
// matched job it read as an unfinished placeholder. It is the product's deliberate picture of a withheld value,
// so it keeps the bar (the shared .qd-seal from ui/sealed.tsx, which draws the lock at its inline start) and now
// says what it is in words a supplier reads at a glance: "Hidden until you are chosen". A screen reader hears
// "Customer name: hidden until you are chosen"; the bar itself is decoration and is hidden from it.
// English only: the supplier portal is English, at /ar/portal too (founder ruling 1008).
import { Seal } from '@/components/ui/sealed';
import { cn } from '@/lib/utils';

export const SEALED_CUSTOMER_TEXT = 'Hidden until you are chosen';

export function SealedCustomer({ className }: { className?: string }) {
  return (
    <span data-testid="sealed-customer" lang="en" className={cn('inline-flex items-center gap-2 normal-case tracking-normal', className)}>
      <span aria-hidden className="inline-flex"><Seal className="w-[7ch] leading-[1.35]">{' '}</Seal></span>
      <span className="font-sans text-[12px] font-semibold text-foreground"><span className="sr-only">Customer name: </span>{SEALED_CUSTOMER_TEXT}</span>
    </span>
  );
}
