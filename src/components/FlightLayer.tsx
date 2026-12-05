import { useImperativeHandle, useRef, type Ref } from 'react';
import { Butterfly } from './Butterfly';

export interface FlightHandle {
  /** Flies a butterfly from the centre of `from` to the centre of `to`. Resolves on arrival. */
  fly: (from: DOMRect, to: DOMRect) => Promise<void>;
}

const SIZE = 30;
const H = (SIZE * 108) / 128;
const DURATION = 1300;
const STEPS = 48;
const TRAIL = [
  { delay: 70, opacity: 0.42 },
  { delay: 140, opacity: 0.3 },
  { delay: 210, opacity: 0.2 },
  { delay: 280, opacity: 0.12 },
];

const easeInOut = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Keyframes along a quadratic Bézier: transform + opacity only. */
function pathFrames(from: DOMRect, to: DOMRect, opacityScale: number): Keyframe[] {
  const s = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
  const e = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
  // Control point near (start.x, end.y): rises first, then glides across.
  const c = { x: s.x - (s.x - e.x) * 0.15, y: e.y + (s.y - e.y) * 0.1 };
  const frames: Keyframe[] = [];
  for (let i = 0; i <= STEPS; i++) {
    const u = i / STEPS;
    const t = easeInOut(u);
    const mt = 1 - t;
    const x = mt * mt * s.x + 2 * mt * t * c.x + t * t * e.x;
    const y = mt * mt * s.y + 2 * mt * t * c.y + t * t * e.y;
    const dx = 2 * mt * (c.x - s.x) + 2 * t * (e.x - c.x);
    const dy = 2 * mt * (c.y - s.y) + 2 * t * (e.y - c.y);
    // Heading relative to "straight up", scaled down to a gentle tilt.
    let heading = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (heading > 180) heading -= 360;
    const rot = clamp(heading * 0.25, -20, 20);
    const scale = 1.6 - 0.6 * t;
    const opacity = (u < 0.06 ? u / 0.06 : u > 0.88 ? (1 - u) / 0.12 : 1) * opacityScale;
    frames.push({
      offset: u,
      transform: `translate(${x - SIZE / 2}px, ${y - H / 2}px) rotate(${rot}deg) scale(${scale})`,
      opacity,
    });
  }
  return frames;
}

/** Fixed, pointer-transparent overlay: never affects layout. */
export function FlightLayer({ ref }: { ref?: Ref<FlightHandle> }) {
  const nodes = useRef<(HTMLDivElement | null)[]>([]);

  useImperativeHandle(ref, () => ({
    fly: async (from, to) => {
      const [lead, ...trail] = nodes.current;
      if (!lead) return;
      const opts: KeyframeAnimationOptions = { duration: DURATION, easing: 'linear', fill: 'none' };
      trail.forEach((n, i) => n?.animate(pathFrames(from, to, TRAIL[i].opacity), { ...opts, delay: TRAIL[i].delay }));
      await lead.animate(pathFrames(from, to, 1), opts).finished;
    },
  }));

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {[0, 1, 2, 3, 4].map((i) => (
        <div
          key={i}
          ref={(el) => {
            nodes.current[i] = el;
          }}
          className="absolute top-0 left-0 will-change-transform"
          style={{ opacity: 0 }}
        >
          <Butterfly size={SIZE} />
        </div>
      ))}
    </div>
  );
}
