/*
 * Oddie the Owl, the mascot, as pixel art: a knowledge owl who's a little off. Mismatched socks (one striped, one
 * polka-dot), a crooked graduation cap, and one eye always a bit wider than the other.
 *
 * Common: a slow, bored blink. Uncommon: a curious head tilt. Rare: puffs up, eyes wide. Legendary: a full owl
 * head-turn and a hop. Out of time: droops while a heart drops away. Animations move in steps, like sprites.
 */
import { motion, useAnimationControls } from 'framer-motion';
import { useEffect } from 'react';
import type { Tier } from '../game/rarity';
import { reducedMotion } from './util';

export type Mood = 'idle' | 'thinking' | Tier | 'timeout' | 'miss' | 'win';

/*
 * The sprite, 16 pixels wide. k outline, b feathers, d wing shade, l belly, w eye white, y beak and feet,
 * r and v the striped sock, u and v the dotted one.
 */
const HEAD = [
  '.k............k.',
  '.kk..........kk.',
  '.kbk........kbk.',
  '.kbbkkkkkkkkbbk.',
  'kbbbbbbbbbbbbbbk',
  'kbwwwbbbbbwwwwbk',
  'kbwwwbbbbbwwwwbk',
  'kbwwwbbyybwwwwbk',
  'kbbbbbbyybwwwwbk',
  'kbbbbbbbbbbbbbbk',
];
const BODY = [
  '.kbbllllllllbbk.',
  'kdbllllllllllbdk',
  'kdbllllllllllbdk',
  'kdbllllllllllbdk',
  'kdbbllllllllbbdk',
  '.kdbbbbbbbbbbdk.',
  '..kkkkkkkkkkkk..',
];
const LEGS = ['....rr....uv....', '....vv....vu....', '....rr....uv....', '...yyy....yyy...'];
const CAP = ['.cccccccccccccc.', 'cccccccccccccccc', '....cccccccc.g..', '....cccccccc.g..', '.............gg.'];

function pixels(rows: string[], top: number) {
  const out: JSX.Element[] = [];
  rows.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch !== '.') out.push(<rect key={`${x},${y}`} x={x} y={top + y} width={1.02} height={1.02} className={`px-${ch}`} />);
    }),
  );
  return out;
}

const head = pixels(HEAD, 0);
const body = pixels(BODY, HEAD.length);
const legs = pixels(LEGS, HEAD.length + BODY.length);
const cap = pixels(CAP, -2);
/** stepped easing, so moves land on whole frames like a sprite */
const steps = (n: number) => (t: number) => Math.min(1, Math.floor(t * n) / (n - 1 || 1));

export function Oddie({ mood, beat, size = 120 }: { mood: Mood; /** changes on each new reaction, to replay it */ beat: number; size?: number }) {
  const headCtl = useAnimationControls();
  const bodyCtl = useAnimationControls();
  const lids = useAnimationControls();
  const all = useAnimationControls();

  useEffect(() => {
    if (reducedMotion()) return;
    switch (mood) {
      case 'legendary':
        // owls really do turn their heads almost all the way round
        void headCtl.start({ scaleX: [1, -1, 1], rotate: 0, transition: { duration: 1, ease: steps(6) } });
        void all.start({ y: [0, -3, 0, -2, 0], transition: { duration: 0.9, ease: steps(5) } });
        break;
      case 'rare':
        void bodyCtl.start({ scale: [1, 1.12, 1.06, 1.1, 1], transition: { duration: 1, ease: steps(5) } });
        void headCtl.start({ rotate: 0, scaleX: 1 });
        break;
      case 'uncommon':
        void headCtl.start({ rotate: [0, 14], scaleX: 1, transition: { duration: 0.3, ease: steps(3) } });
        void bodyCtl.start({ scale: 1, y: 0 });
        break;
      case 'common':
        void headCtl.start({ rotate: 0, scaleX: 1 });
        void lids.start({ scaleY: [0, 0.7, 0.7, 0], transition: { duration: 1.8, times: [0, 0.3, 0.8, 1], ease: steps(3) } });
        break;
      case 'miss':
        void headCtl.start({ x: [0, -1, 1, -1, 1, 0], transition: { duration: 0.5, ease: steps(6) } });
        break;
      case 'timeout':
        void headCtl.start({ rotate: -12, scaleX: 1, transition: { duration: 0.3, ease: steps(3) } });
        void bodyCtl.start({ y: [0, 1], transition: { duration: 0.3, ease: steps(2) } });
        void lids.start({ scaleY: 0.55, transition: { duration: 0.3, ease: steps(3) } });
        break;
      case 'win':
        void all.start({ y: [0, -3, 0, -3, 0], transition: { duration: 1, ease: steps(5) } });
        void headCtl.start({ rotate: [0, -10, 10, 0], scaleX: 1, transition: { duration: 1, ease: steps(4) } });
        break;
      default:
        void headCtl.start({ rotate: 0, scaleX: 1, x: 0, transition: { duration: 0.2 } });
        void bodyCtl.start({ scale: 1, y: 0, transition: { duration: 0.2 } });
        void lids.start({ scaleY: 0 });
    }
  }, [mood, beat, headCtl, bodyCtl, lids, all]);

  useEffect(() => {
    if (reducedMotion()) return;
    const t = setInterval(() => {
      if (mood === 'idle' || mood === 'thinking') void lids.start({ scaleY: [0, 1, 0], transition: { duration: 0.24, ease: steps(3) } });
    }, 4200);
    return () => clearInterval(t);
  }, [mood, lids]);

  const wide = mood === 'rare' || mood === 'legendary';
  const look = mood === 'thinking' ? { x: 1, y: -1 } : { x: 0, y: 0 };
  const h = HEAD.length + BODY.length + LEGS.length;
  return (
    <svg className="oddie" viewBox={`-3 -4 22 ${h + 6}`} width={size} height={(size * (h + 6)) / 22} role="img" aria-label="Oddie the owl" shapeRendering="crispEdges">
      {/* the block Oddie stands on */}
      <rect x={-2} y={h} width={20} height={1.5} className="px-grass" />
      <rect x={-2} y={h + 1.5} width={20} height={0.5} className="px-dirt" />
      <motion.g animate={all}>
        <g>{legs}</g>
        <motion.g animate={bodyCtl} style={{ transformOrigin: '8px 16px', transformBox: 'view-box' }}>
          {body}
          <motion.g animate={headCtl} style={{ transformOrigin: '8px 9px', transformBox: 'view-box' }}>
            {head}
            {/* the right eye is always a bit wider; both open up for a rare find */}
            {wide && <rect x={1} y={4} width={5} height={5} className="px-w" />}
            {wide && <rect x={9} y={4} width={6} height={6} className="px-w" />}
            <g transform={`translate(${look.x} ${look.y})`}>
              <rect x={3} y={6} width={1} height={1} className="px-k" />
              <rect x={11} y={6} width={2} height={2} className="px-k" />
              <rect x={12} y={6} width={1} height={1} className="px-glint" />
            </g>
            {wide && <rect x={7} y={7} width={2} height={2} className="px-y" />}
            {/* eyelids for blinks and yawns */}
            <motion.g animate={lids} initial={{ scaleY: 0 }} style={{ transformOrigin: '8px 5px', transformBox: 'view-box' }}>
              <rect x={2} y={5} width={3} height={3} className="px-lid" />
              <rect x={10} y={5} width={4} height={4} className="px-lid" />
            </motion.g>
            {/* a crooked mortarboard */}
            <g transform="rotate(-9 8 0)">{cap}</g>
          </motion.g>
        </motion.g>
      </motion.g>
      {mood === 'timeout' && (
        <motion.g
          key={beat}
          initial={{ x: 15, y: 12, opacity: 1 }}
          animate={{ x: [15, 16, 17, 17, 18], y: [12, 15, 18, 21, 24], opacity: [1, 1, 1, 0.6, 0] }}
          transition={{ duration: 1.6, ease: steps(5) }}
        >
          <path d="M0 1h1v-1h1v1h1v-1h1v1h1v1h-1v1h-1v1h-1v-1h-1v-1h-1z" className="px-heart" transform="scale(0.8)" />
        </motion.g>
      )}
    </svg>
  );
}
