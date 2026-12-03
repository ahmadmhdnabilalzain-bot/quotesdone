'use client';
import type { ReactNode } from 'react';
import { t } from '../portalText';

// THE DOORWAY GOT THE SAME TREATMENT AS THE HOUSE.
//
// Signing in and finishing a profile were a single 400px card floating in the middle of an
// otherwise empty dark page — the same "extremely basic" the founder described about the portal
// behind it, on the screen a customer sees FIRST. This is the standard two-column product sign-in:
// the promise on one side, the form on the other, and on a phone just the form, because a phone
// has no room for a column of reassurance above the field you came to type in.
//
// The three lines are the product's actual terms, not marketing filler — free to post, anonymous
// until you choose, 3% only on a reveal. A customer deciding whether to sign up is deciding about
// exactly those three facts.
function AuthShell({ lang, children }: { lang: string; children: ReactNode }) {
  const points = ['auth_p1', 'auth_p2', 'auth_p3'];
  return (
    <div className="mx-auto grid w-full max-w-[1080px] items-center gap-10 px-4 py-10 sm:px-5 md:min-h-[76vh] md:grid-cols-[1.05fr_minmax(380px,420px)] md:py-16">
      <div className="hidden md:block">
        <p className="text-[13px] font-semibold text-muted-foreground">{t(lang, 'auth_kicker')}</p>
        <h2 className="mt-3 font-head text-h2 text-foreground">{t(lang, 'auth_h')}</h2>
        <p className="mt-4 max-w-[46ch] text-lead text-muted-foreground">{t(lang, 'auth_sub')}</p>
        <p className="mt-6 font-head text-[17px] font-semibold tracking-snug text-foreground">{t(lang, 'auth_seal')}</p>
        <ol className="mt-8 flex flex-col divide-y divide-border border-y border-border">
          {points.map((k, i) => (
            <li key={k} className="flex items-start gap-4 py-3.5">
              <span className="mt-0.5 w-6 shrink-0 text-[13px] font-semibold tabular-nums text-muted-foreground">{i + 1}</span>
              <span className="text-copy leading-relaxed text-foreground/90">{t(lang, k)}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="w-full justify-self-center md:justify-self-end">{children}</div>
    </div>
  );
}
export { AuthShell };
