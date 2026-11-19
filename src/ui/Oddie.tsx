/*
 * Oddie the owl: a knowledge owl who's a little off. Crooked graduation cap, one eye wider than the other, and
 * mismatched socks (one striped, one polka-dot). Oddie reacts to every answer:
 *   common: a slow, bored blink · uncommon: a curious head tilt · rare: feathers puff up, eyes go wide
 *   legendary: a full head spin with confetti · out of time: droops while a feather floats away · a miss: a head shake
 */
import { motion, useAnimationControls } from 'framer-motion';
import { useEffect } from 'react';
import type { Tier } from '../game/rarity';
import { reducedMotion } from './Tile';

export type Mood = 'idle' | 'thinking' | Tier | 'timeout' | 'miss' | 'win';

const HEAD = { transformOrigin: '60px 58px', transformBox: 'view-box' } as const;
const BODY = { transformOrigin: '60px 120px', transformBox: 'view-box' } as const;

export function Oddie({ mood, beat, size = 96 }: { mood: Mood; /** changes on each new reaction, to replay it */ beat: number; size?: number }) {
  const head = useAnimationControls();
  const body = useAnimationControls();
  const lids = useAnimationControls();

  useEffect(() => {
    if (reducedMotion()) return;
    const spring = { type: 'spring', stiffness: 260, damping: 14 } as const;
    switch (mood) {
      case 'legendary':
        void head.start({ rotate: [0, 360], transition: { duration: 0.9, ease: [0.4, 0, 0.2, 1] } });
        void body.start({ y: [0, -18, 0], scale: [1, 1.08, 1], transition: { duration: 0.9 } });
        break;
      case 'rare':
        void body.start({ scale: [1, 1.16, 1.04, 1.1, 1], transition: { duration: 0.9 } });
        void head.start({ rotate: 0 });
        break;
      case 'uncommon':
        void head.start({ rotate: [0, 16, 12], transition: spring });
        void body.start({ scale: 1, y: 0 });
        break;
      case 'common':
        void head.start({ rotate: 0 });
        void lids.start({ scaleY: [0, 0.75, 0.75, 0], transition: { duration: 1.6, times: [0, 0.3, 0.8, 1] } });
        break;
      case 'miss':
        void head.start({ rotate: [0, -12, 12, -8, 8, 0], transition: { duration: 0.5 } });
        break;
      case 'timeout':
        void head.start({ rotate: -8, transition: spring });
        void body.start({ y: [0, 6, 4], transition: spring });
        void lids.start({ scaleY: [0, 0.5], transition: { duration: 0.3 } });
        break;
      case 'win':
        void body.start({ y: [0, -14, 0, -10, 0], transition: { duration: 1.1 } });
        break;
      default:
        void head.start({ rotate: 0, transition: spring });
        void body.start({ scale: 1, y: 0, transition: spring });
        void lids.start({ scaleY: 0 });
    }
  }, [mood, beat, head, body, lids]);

  // an idle blink every few seconds
  useEffect(() => {
    if (reducedMotion()) return;
    const id = setInterval(() => {
      if (mood === 'idle' || mood === 'thinking') void lids.start({ scaleY: [0, 1, 0], transition: { duration: 0.22 } });
    }, 3800);
    return () => clearInterval(id);
  }, [mood, lids]);

  const wide = mood === 'rare' || mood === 'legendary';
  return (
    <div className="oddie" style={{ width: size, height: size * 1.25 }}>
      <svg viewBox="0 0 120 150" width={size} height={size * 1.25} aria-label="Oddie the owl" role="img">
        <defs>
          <pattern id="stripes" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#fff" />
            <rect width="6" height="3" fill="#ff6b5b" />
          </pattern>
          <pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="#3d7cf2" />
            <circle cx="3" cy="3" r="1.3" fill="#fff" />
          </pattern>
        </defs>
        {/* socks */}
        <g>
          <rect x="38" y="122" width="14" height="20" rx="5" fill="url(#stripes)" stroke="#2a1d14" strokeWidth="1.5" />
          <rect x="68" y="122" width="14" height="20" rx="5" fill="url(#dots)" stroke="#2a1d14" strokeWidth="1.5" />
          <ellipse cx="44" cy="143" rx="9" ry="4" fill="#f2a33a" />
          <ellipse cx="76" cy="143" rx="9" ry="4" fill="#f2a33a" />
        </g>
        <motion.g animate={body} style={BODY}>
          {/* body and wings */}
          <ellipse cx="60" cy="92" rx="38" ry="36" fill="#8a5a3c" />
          <ellipse cx="25" cy="94" rx="10" ry="22" fill="#6e4429" transform="rotate(12 25 94)" />
          <ellipse cx="95" cy="94" rx="10" ry="22" fill="#6e4429" transform="rotate(-12 95 94)" />
          <ellipse cx="60" cy="100" rx="24" ry="24" fill="#ecd3a6" />
          {[0, 1, 2].map((r) =>
            [-1, 0, 1].map((c) => <path key={`${r}${c}`} d={`M${52 + c * 9 - (r % 2) * 4} ${90 + r * 9} q4 5 8 0`} stroke="#c9a877" strokeWidth="1.6" fill="none" strokeLinecap="round" />),
          )}
          <motion.g animate={head} style={HEAD}>
            {/* head, ear tufts */}
            <path d="M28 34 L36 14 L46 30 Z" fill="#6e4429" />
            <path d="M92 34 L84 14 L74 30 Z" fill="#6e4429" />
            <ellipse cx="60" cy="52" rx="36" ry="30" fill="#8a5a3c" />
            {/* eyes: the right one always a little wider, as if mid-thought */}
            <circle cx="45" cy="52" r={wide ? 15 : 13} fill="#fff" stroke="#2a1d14" strokeWidth="2" />
            <circle cx="76" cy="51" r={wide ? 18 : 16} fill="#fff" stroke="#2a1d14" strokeWidth="2" />
            <circle cx={mood === 'thinking' ? 49 : 46} cy={mood === 'thinking' ? 49 : 53} r="6" fill="#1b1530" />
            <circle cx={mood === 'thinking' ? 80 : 77} cy={mood === 'thinking' ? 48 : 52} r="7" fill="#1b1530" />
            <circle cx="48" cy="50" r="2" fill="#fff" />
            <circle cx="80" cy="49" r="2.3" fill="#fff" />
            {/* eyelids for blinks and yawns */}
            <motion.g animate={lids} initial={{ scaleY: 0 }} style={{ transformOrigin: '60px 36px', transformBox: 'view-box' }}>
              <rect x="30" y="36" width="31" height="30" rx="14" fill="#7a4d31" />
              <rect x="58" y="33" width="36" height="34" rx="16" fill="#7a4d31" />
            </motion.g>
            {/* beak */}
            <path d="M56 63 L64 63 L60 72 Z" fill="#f2a33a" stroke="#c97a14" strokeWidth="1" />
            {/* a crooked graduation cap */}
            <g transform="rotate(-14 60 22)">
              <rect x="44" y="18" width="32" height="10" rx="2" fill="#1b1530" />
              <path d="M30 18 L60 6 L90 18 L60 28 Z" fill="#241b40" stroke="#1b1530" strokeWidth="1" />
              <path d="M84 16 L88 32" stroke="#ffc23d" strokeWidth="2" />
              <circle cx="88" cy="34" r="3" fill="#ffc23d" />
            </g>
          </motion.g>
        </motion.g>
        {mood === 'timeout' && (
          <motion.path
            key={beat}
            d="M0 0 q6 -10 12 0 q-6 4 -12 0 Z"
            fill="#8a5a3c"
            initial={{ x: 90, y: 90, opacity: 1, rotate: 0 }}
            animate={{ x: 112, y: 140, opacity: 0, rotate: 120 }}
            transition={{ duration: 1.6, ease: 'easeIn' }}
          />
        )}
      </svg>
    </div>
  );
}

const CONFETTI = ['#ffc23d', '#ff6b5b', '#3d7cf2', '#2fb36d', '#b67dff', '#fff'];

/** A burst of confetti for a legendary answer. */
export function Confetti({ beat }: { beat: number }) {
  if (reducedMotion()) return null;
  return (
    <div className="confetti" key={beat} aria-hidden>
      {Array.from({ length: 36 }, (_, i) => {
        const angle = (i / 36) * Math.PI * 2;
        const dist = 120 + (i % 5) * 40;
        return (
          <motion.span
            key={i}
            style={{ background: CONFETTI[i % CONFETTI.length] }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
            animate={{ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist + 160, opacity: 0, rotate: 540, scale: 0.6 }}
            transition={{ duration: 1.4 + (i % 4) * 0.2, ease: [0.2, 0.7, 0.4, 1] }}
          />
        );
      })}
    </div>
  );
}
