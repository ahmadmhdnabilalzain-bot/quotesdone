'use client';
// THE SUPPLIER'S STICKY BOTTOM BARS PUBLISH THEIR REAL HEIGHT (round-4 review of 3 Dec 2026, R1). The Confirm bar of the services
// check screen, screen 1's bar and the question cards' Back/Next bar are `sticky bottom-0`. A fixed scroll-mb-36 (144 px) under-ran
// the Confirm bar at 390 px when it carries the two-line "Tick at least one service" warning (measured 150 px), so a checkbox
// reached by Tab could sit under it. The bar now writes its border-box height to --qd-sup-bar-h on <html>, and globals.css turns
// that into scroll-padding-bottom while a bar marked data-qd-sticky-bar is on the page, so focus moves and scrollIntoView stop
// short of it at every width. Same pattern as PortalShell's --qd-tabbar-h (a callback ref, a border-box observer).
import { useRef } from 'react';

export function useStickyBarHeight() {
  const obs = useRef<ResizeObserver | null>(null);
  return useRef((el: HTMLElement | null) => {
    obs.current?.disconnect(); obs.current = null;
    const root = document.documentElement.style;
    if (!el) { root.removeProperty('--qd-sup-bar-h'); return; }
    const set = () => root.setProperty('--qd-sup-bar-h', el.offsetHeight + 'px');
    set(); obs.current = new ResizeObserver(set); obs.current.observe(el, { box: 'border-box' });
  }).current;   // one stable callback, so React does not detach and re-attach it on every render
}
