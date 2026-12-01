/*
 * Cobble, the mascot: a small cobblestone golem, a block of stone with moss on top, stone legs and long arms, and
 * deep-set eyes that glow. The ore specks in his stone and the glow in his eyes take the color of each answer's
 * rarity. One eye still sits a little higher than the other.
 *
 * Common: a slow, bored blink. Uncommon: a tilt and a hop, emerald glow. Rare: he swells, diamond glow. Legendary:
 * spins round and hops, gold glow and sparks. Out of time: cracks and sags while a heart drops away. All moves land
 * in steps, like a sprite.
 */
import { motion, useAnimationControls } from 'framer-motion';
import { useEffect } from 'react';
import type { Tier } from '../game/rarity';
import { reducedMotion } from './util';

export type Mood = 'idle' | 'thinking' | Tier | 'timeout' | 'miss' | 'win';

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const W = 16;
/** ore specks in the stone */
const ORE = [[1, 9], [2, 10], [13, 11], [12, 12], [6, 13], [7, 13], [8, 12], [3, 13], [13, 3]];
const ORE_SET = new Set(ORE.map(([x, y]) => `${x},${y}`));
/** moss along the top */
const MOSS = new Set(['1,1', '2,1', '3,1', '4,1', '6,1', '7,1', '10,1', '11,1', '12,1', '14,1', '2,2', '7,2', '11,2', '12,2']);

/** The stone block that is his whole body, as rects. */
const BLOCK = (() => {
  const r = rng(42);
  const out: JSX.Element[] = [];
  for (let y = 0; y < W; y++)
    for (let x = 0; x < W; x++) {
      const edge = x === 0 || y === 0 || x === W - 1 || y === W - 1;
      let cls: string;
      if (edge) cls = 'cb-k';
      else if (ORE_SET.has(`${x},${y}`)) cls = 'cb-ore';
      else if (MOSS.has(`${x},${y}`)) cls = (x + y) % 3 ? 'cb-moss' : 'cb-moss-lo';
      else {
        const v = r();
        // a lighter top-left and darker bottom-right, so the block reads as a block
        const shade = (x + y) / (2 * W) + (v - 0.5) * 0.7;
        cls = shade < 0.32 ? 'cb-a' : shade < 0.55 ? 'cb-b' : shade < 0.72 ? 'cb-c' : 'cb-d';
      }
      out.push(<rect key={`${x},${y}`} x={x} y={y} width={1.02} height={1.02} className={cls} />);
    }
  return out;
})();

/** stepped easing, so moves land on whole frames */
const steps = (n: number) => (t: number) => Math.min(1, Math.floor(t * n) / (n - 1 || 1));

const SPARKS = [
  [-4, 2], [19, 4], [-4, 12], [20, 13], [8, -3], [3, -2], [14, -2],
];

export function Mascot({ mood, beat, size = 120 }: { mood: Mood; /** changes on each new reaction, to replay it */ beat: number; size?: number }) {
  const body = useAnimationControls();
  const face = useAnimationControls();
  const lids = useAnimationControls();
  const all = useAnimationControls();

  useEffect(() => {
    if (reducedMotion()) return;
    switch (mood) {
      case 'legendary':
        void body.start({ scaleX: [1, -1, 1, -1, 1], rotate: 0, transition: { duration: 1, ease: steps(8) } });
        void all.start({ y: [0, -4, 0, -3, 0], transition: { duration: 1, ease: steps(5) } });
        break;
      case 'rare':
        void body.start({ scale: [1, 1.1, 1.04, 1.08, 1], rotate: 0, scaleX: 1, transition: { duration: 1, ease: steps(5) } });
        break;
      case 'uncommon':
        void body.start({ rotate: [0, 10], scaleX: 1, scale: 1, transition: { duration: 0.3, ease: steps(3) } });
        void all.start({ y: [0, -2, 0], transition: { duration: 0.4, ease: steps(3) } });
        break;
      case 'common':
        void body.start({ rotate: 0, scaleX: 1, scale: 1 });
        void lids.start({ scaleY: [0, 0.7, 0.7, 0], transition: { duration: 1.8, times: [0, 0.3, 0.8, 1], ease: steps(3) } });
        break;
      case 'miss':
        void body.start({ x: [0, -1, 1, -1, 1, 0], rotate: 0, transition: { duration: 0.5, ease: steps(6) } });
        break;
      case 'timeout':
        void body.start({ rotate: -8, scaleX: 1, scale: 1, transition: { duration: 0.3, ease: steps(3) } });
        void all.start({ y: [0, 1], transition: { duration: 0.3, ease: steps(2) } });
        void lids.start({ scaleY: 0.55, transition: { duration: 0.3, ease: steps(3) } });
        break;
      case 'win':
        void all.start({ y: [0, -4, 0, -4, 0], transition: { duration: 1, ease: steps(5) } });
        void body.start({ rotate: [0, -8, 8, 0], scaleX: 1, scale: 1, transition: { duration: 1, ease: steps(4) } });
        break;
      default:
        void body.start({ rotate: 0, scaleX: 1, scale: 1, x: 0, transition: { duration: 0.2 } });
        void all.start({ y: 0 });
        void lids.start({ scaleY: 0 });
    }
    void face.start({ x: mood === 'thinking' ? 1 : 0, y: mood === 'thinking' ? -1 : 0, transition: { duration: 0.2, ease: steps(2) } });
  }, [mood, beat, body, face, lids, all]);

  useEffect(() => {
    if (reducedMotion()) return;
    const t = setInterval(() => {
      if (mood === 'idle' || mood === 'thinking') void lids.start({ scaleY: [0, 1, 0], transition: { duration: 0.24, ease: steps(3) } });
    }, 4200);
    return () => clearInterval(t);
  }, [mood, lids]);

  const wide = mood === 'rare' || mood === 'legendary';
  const ore = mood === 'uncommon' || mood === 'rare' || mood === 'legendary' ? mood : mood === 'win' ? 'legendary' : 'common';
  const h = 24;
  return (
    <svg className={`mascot ore-${ore}`} viewBox={`-5 -4 26 ${h + 5}`} width={size} height={(size * (h + 5)) / 26} role="img" aria-label="Cobble the stone golem" shapeRendering="crispEdges">
      {/* his shadow */}
      <rect x={-1} y={22} width={18} height={1} className="cb-shadow" />
      <motion.g animate={all}>
        {/* stone legs */}
        <g>
          <rect x={2} y={16} width={4} height={6} className="cb-k" />
          <rect x={3} y={16} width={2} height={5} className="cb-c" />
          <rect x={3} y={16} width={1} height={5} className="cb-b" />
          <rect x={10} y={16} width={4} height={6} className="cb-k" />
          <rect x={11} y={16} width={2} height={5} className="cb-d" />
          <rect x={11} y={16} width={1} height={5} className="cb-c" />
        </g>
        <motion.g animate={body} style={{ transformOrigin: '8px 16px', transformBox: 'view-box' }}>
          {/* long arms, hanging */}
          <rect x={-3} y={5} width={3} height={11} className="cb-k" />
          <rect x={-2} y={5} width={2} height={10} className="cb-b" />
          <rect x={-2} y={13} width={2} height={2} className="cb-d" />
          <rect x={16} y={5} width={3} height={11} className="cb-k" />
          <rect x={16} y={5} width={2} height={10} className="cb-c" />
          <rect x={16} y={13} width={2} height={2} className="cb-d" />
          {BLOCK}
          <motion.g animate={face}>
            {/* deep-set eyes under a heavy brow; the left one sits a little higher */}
            <rect x={2} y={4} width={5} height={1} className="cb-d" />
            <rect x={9} y={5} width={5} height={1} className="cb-d" />
            <rect x={3} y={5} width={3} height={wide ? 3 : 2} className="cb-k" />
            <rect x={10} y={6} width={3} height={wide ? 3 : 2} className="cb-k" />
            <rect x={4} y={5} width={1} height={wide ? 2 : 1} className="cb-eye" />
            <rect x={11} y={6} width={1} height={wide ? 2 : 1} className="cb-eye" />
            {/* a flat mouth, cut into the stone */}
            <rect x={5} y={10} width={6} height={1} className="cb-m" />
            <motion.g animate={lids} initial={{ scaleY: 0 }} style={{ transformOrigin: '8px 5px', transformBox: 'view-box' }}>
              <rect x={3} y={5} width={3} height={3} className="cb-c" />
              <rect x={10} y={6} width={3} height={3} className="cb-c" />
            </motion.g>
          </motion.g>
          {/* cracks when time runs out */}
          {mood === 'timeout' && <path d="M1 11h2v1h1v1h2M14 2v2h-1v1h-1" className="cb-crack" />}
        </motion.g>
      </motion.g>
      {ore === 'legendary' &&
        !reducedMotion() &&
        SPARKS.map(([x, y], k) => (
          <motion.rect
            key={`${beat}-${k}`}
            x={x}
            y={y}
            width={1}
            height={1}
            className="cb-spark"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 0] }}
            transition={{ duration: 0.8, delay: k * 0.12, repeat: 2, ease: steps(3) }}
          />
        ))}
      {mood === 'timeout' && (
        <motion.g
          key={beat}
          initial={{ x: 15, y: 10, opacity: 1 }}
          animate={{ x: [15, 16, 17, 17, 18], y: [10, 13, 16, 19, 22], opacity: [1, 1, 1, 0.6, 0] }}
          transition={{ duration: 1.6, ease: steps(5) }}
        >
          <path d="M0 1h1v-1h1v1h1v-1h1v1h1v1h-1v1h-1v1h-1v-1h-1v-1h-1z" className="cb-heart" transform="scale(0.8)" />
        </motion.g>
      )}
    </svg>
  );
}
