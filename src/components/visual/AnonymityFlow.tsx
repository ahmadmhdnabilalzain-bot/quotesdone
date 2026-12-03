'use client';
// Two-way anonymity: the brief travels customer → platform → suppliers with the customer masked,
// quotes travel back with every supplier masked, and only at the reveal do the two chosen parties
// see each other. SMIL packets, three phases on a timer; paused off-screen, static under
// reduced motion. In Arabic the diagram mirrors (customer on the right), text does not.
// The markup lives in ./AnonymityDiagram so the poster draws the same diagram before this mounts.
import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion, useSceneGate, type SceneProps } from './gate';
import { AnonymityDiagram, AnonymityCaption } from './AnonymityDiagram';

const PHASE_MS = 3200;

export default function AnonymityFlow({ locale }: SceneProps) {
  const ref = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const { active } = useSceneGate(ref);
  const [phase, setPhase] = useState(2);
  const still = !active || prefersReducedMotion();

  useEffect(() => {
    if (still) return;
    const id = setInterval(() => setPhase((p) => (p + 1) % 3), PHASE_MS);
    return () => clearInterval(id);
  }, [still]);
  useEffect(() => {
    if (still) svg.current?.pauseAnimations();
    else svg.current?.unpauseAnimations();
  }, [still]);

  return (
    <div ref={ref} className="relative w-full">
      <AnonymityDiagram locale={locale} phase={phase} still={still} svgRef={svg} />
      <AnonymityCaption locale={locale} phase={phase} />
    </div>
  );
}
