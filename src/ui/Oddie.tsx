/*
 * Oddie, drawn as a field-guide engraving: ink lines and hatching on paper, perched on a branch. Still a little off:
 * a crooked mortarboard, one eye wider than the other, and mismatched socks (one striped, one dotted).
 *   common: a slow, bored blink · uncommon: a curious head tilt · rare: feathers puff, eyes go wide
 *   legendary: a full owl head-turn · out of time: droops while a feather drifts down · a miss: a head shake
 */
import { motion, useAnimationControls } from 'framer-motion';
import { useEffect, useId } from 'react';
import type { Tier } from '../game/rarity';
import { reducedMotion } from './util';

export type Mood = 'idle' | 'thinking' | Tier | 'timeout' | 'miss' | 'win';

const HEAD = { transformOrigin: '70px 62px', transformBox: 'view-box' } as const;
const BODY = { transformOrigin: '70px 140px', transformBox: 'view-box' } as const;

/** Breast feathers: rows of small scalloped strokes, like an engraver's texture. */
const SCALLOPS = (() => {
  const out: string[] = [];
  for (let r = 0; r < 6; r++) {
    const y = 92 + r * 8;
    const half = 18 - Math.abs(r - 2) * 2.5;
    for (let x = 70 - half; x <= 70 + half; x += 7) out.push(`M${x - 3 + (r % 2) * 3.5} ${y} q3 4 6 0`);
  }
  return out.join(' ');
})();

/** Facial disc: fine radial strokes round each eye. */
const rays = (cx: number, cy: number, r1: number, r2: number) =>
  Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2;
    return `M${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1).toFixed(1)} L${(cx + Math.cos(a) * r2).toFixed(1)} ${(cy + Math.sin(a) * r2).toFixed(1)}`;
  }).join(' ');

/** Shading: diagonal hatching, clipped to the body's shadow side. */
const HATCH = Array.from({ length: 22 }, (_, i) => `M${30 + i * 4} 150 L${70 + i * 4} 60`).join(' ');

export function Oddie({ mood, beat, size = 120 }: { mood: Mood; /** changes on each new reaction, to replay it */ beat: number; size?: number }) {
  const head = useAnimationControls();
  const body = useAnimationControls();
  const lids = useAnimationControls();
  const id = useId().replace(/:/g, '');

  useEffect(() => {
    if (reducedMotion()) return;
    const spring = { type: 'spring', stiffness: 220, damping: 16 } as const;
    switch (mood) {
      case 'legendary':
        // owls really do turn their heads almost all the way round
        void head.start({ rotate: [0, 200, 360], transition: { duration: 1.3, times: [0, 0.55, 1], ease: [0.45, 0, 0.2, 1] } });
        void body.start({ scale: [1, 1.06, 1], transition: { duration: 1.3 } });
        break;
      case 'rare':
        void body.start({ scale: [1, 1.12, 1.03, 1.07, 1], transition: { duration: 1 } });
        void head.start({ rotate: 0 });
        break;
      case 'uncommon':
        void head.start({ rotate: [0, 18, 13], transition: spring });
        void body.start({ scale: 1 });
        break;
      case 'common':
        void head.start({ rotate: 0 });
        void lids.start({ scaleY: [0, 0.7, 0.7, 0], transition: { duration: 1.8, times: [0, 0.3, 0.8, 1] } });
        break;
      case 'miss':
        void head.start({ rotate: [0, -14, 14, -9, 9, 0], transition: { duration: 0.55 } });
        break;
      case 'timeout':
        void head.start({ rotate: -10, transition: spring });
        void body.start({ y: [0, 4, 3], transition: spring });
        void lids.start({ scaleY: [0, 0.55], transition: { duration: 0.35 } });
        break;
      case 'win':
        void body.start({ y: [0, -8, 0, -5, 0], transition: { duration: 1.2 } });
        void head.start({ rotate: [0, -10, 10, 0], transition: { duration: 1.2 } });
        break;
      default:
        void head.start({ rotate: 0, transition: spring });
        void body.start({ scale: 1, y: 0, transition: spring });
        void lids.start({ scaleY: 0 });
    }
  }, [mood, beat, head, body, lids]);

  useEffect(() => {
    if (reducedMotion()) return;
    const t = setInterval(() => {
      if (mood === 'idle' || mood === 'thinking') void lids.start({ scaleY: [0, 1, 0], transition: { duration: 0.24 } });
    }, 4200);
    return () => clearInterval(t);
  }, [mood, lids]);

  const wide = mood === 'rare' || mood === 'legendary';
  const look = mood === 'thinking' ? { x: 2.5, y: -2.5 } : { x: 0, y: 0 };
  return (
    <svg className="oddie" viewBox="0 0 140 170" width={size} height={(size * 170) / 140} role="img" aria-label="Oddie the owl">
      <defs>
        <clipPath id={`shade-${id}`}>
          <path d="M70 44 C104 44 112 84 108 112 C104 138 88 148 70 148 C82 130 88 100 84 70 C82 58 78 50 70 44 Z" />
        </clipPath>
      </defs>
      <g className="ink" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {/* the branch */}
        <path d="M4 152 C40 148 80 151 136 146" strokeWidth="2.2" />
        <path d="M14 151 C20 156 22 160 20 166 M112 148 C122 140 128 140 134 136 M118 145 c4 -8 12 -10 16 -8 c-4 6 -10 9 -16 8" strokeWidth="1.2" />
        {/* socks: one striped, one dotted */}
        <path d="M56 132 v14 q0 4 5 4 h6 v-18" className="paper" strokeWidth="1.4" />
        <path d="M56 137 h11 M56 141 h11 M56 145 h11" strokeWidth="1" className="accent-stroke" />
        <path d="M74 132 v18 h6 q5 0 5 -4 v-14" className="paper" strokeWidth="1.4" />
        {[0, 1, 2].map((r) => [0, 1].map((c) => <circle key={`${r}${c}`} cx={77 + c * 4 + (r % 2) * 2} cy={137 + r * 4} r="0.9" className="ink-fill" />))}
        <path d="M58 150 l-2 4 M62 150 v4 M66 150 l2 4 M76 150 l-2 4 M80 150 v4 M84 150 l2 4" strokeWidth="1.2" />
      </g>
      <motion.g animate={body} style={BODY}>
        <g className="ink" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* body */}
          <path d="M70 44 C104 44 112 84 108 112 C104 138 88 148 70 148 C52 148 36 138 32 112 C28 84 36 44 70 44 Z" className="paper" strokeWidth="1.8" />
          <g clipPath={`url(#shade-${id})`} strokeWidth="0.6" opacity="0.55">
            <path d={HATCH} />
          </g>
          {/* wings, folded */}
          <path d="M36 88 C30 108 34 128 50 140 C46 120 46 102 50 86" className="paper" strokeWidth="1.4" />
          <path d="M104 88 C110 108 106 128 90 140 C94 120 94 102 90 86" className="paper" strokeWidth="1.4" />
          <path d="M40 104 q4 6 8 4 M39 116 q5 6 9 4 M42 128 q4 4 7 3 M100 104 q-4 6 -8 4 M101 116 q-5 6 -9 4 M98 128 q-4 4 -7 3" strokeWidth="0.9" />
          {/* breast feathers */}
          <path d={SCALLOPS} strokeWidth="0.9" />
        </g>
        <motion.g animate={head} style={HEAD}>
          <g className="ink" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* ear tufts and head */}
            <path d="M40 46 L44 22 L56 38 M100 46 L96 22 L84 38" className="paper" strokeWidth="1.6" />
            <path d="M44 26 l4 8 M96 26 l-4 8" strokeWidth="0.8" />
            <ellipse cx="70" cy="62" rx="36" ry="28" className="paper" strokeWidth="1.8" />
            {/* facial disc */}
            <path d={rays(54, 62, wide ? 12 : 11, 17)} strokeWidth="0.6" opacity="0.7" />
            <path d={rays(87, 61, wide ? 14 : 13, 19.5)} strokeWidth="0.6" opacity="0.7" />
            {/* eyes: the right one always a little wider, as if mid-thought */}
            <circle cx="54" cy="62" r={wide ? 11 : 10} className="paper" strokeWidth="1.6" />
            <circle cx="87" cy="61" r={wide ? 13.5 : 12} className="paper" strokeWidth="1.6" />
            <g transform={`translate(${look.x} ${look.y})`}>
              <circle cx="54" cy="62" r="4.6" className="ink-fill" />
              <circle cx="87" cy="61" r="5.6" className="ink-fill" />
              <circle cx="55.6" cy="60.4" r="1.3" className="paper-fill" />
              <circle cx="89" cy="59.2" r="1.6" className="paper-fill" />
            </g>
            {/* eyelids for blinks and yawns */}
            <motion.g animate={lids} initial={{ scaleY: 0 }} style={{ transformOrigin: '70px 48px', transformBox: 'view-box' }}>
              <path d="M43 50 h22 v24 h-22 Z" className="lid" strokeWidth="0" />
              <path d="M74 47 h26 v28 h-26 Z" className="lid" strokeWidth="0" />
            </motion.g>
            {/* beak */}
            <path d="M66 70 L74 70 L70 80 Z" className="paper" strokeWidth="1.4" />
            {/* a crooked mortarboard */}
            <g transform="rotate(-13 70 30)">
              <path d="M54 30 h32 v8 q-16 5 -32 0 Z" className="paper" strokeWidth="1.5" />
              <path d="M38 28 L70 16 L102 28 L70 38 Z" className="ink-fill" strokeWidth="1.5" />
              <path d="M70 27 L98 30 L100 44" strokeWidth="1.2" className="accent-stroke" />
              <path d="M97 44 l3 7 l3 -7" strokeWidth="1.2" className="accent-stroke" />
            </g>
          </g>
        </motion.g>
      </motion.g>
      {mood === 'timeout' && (
        <motion.path
          key={beat}
          className="ink paper"
          strokeWidth="1"
          d="M0 0 C4 -8 10 -8 14 0 C10 3 4 3 0 0 Z M0 0 L14 0"
          initial={{ x: 100, y: 100, opacity: 1, rotate: 0 }}
          animate={{ x: [100, 116, 104, 120], y: [100, 120, 140, 166], opacity: [1, 1, 1, 0], rotate: [0, 30, -20, 40] }}
          transition={{ duration: 2.2, ease: 'easeInOut' }}
        />
      )}
    </svg>
  );
}
