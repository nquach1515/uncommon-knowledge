import { AnimatePresence, motion } from 'framer-motion';
import { ReactNode } from 'react';
import { LIFE_EVERY, MAX_LIVES } from '../game/engine';
import { Tier, TIER_LABEL, TIER_POINTS } from '../game/rarity';
import { SeatView } from '../net/protocol';

/** Each seat has its own colour (coral, sky, lime, violet); yours also gets a white ring. */
export function Avatar({ seat, you, size, index }: { seat: Pick<SeatView, 'name' | 'online'>; you: boolean; size?: number; index: number }) {
  return (
    <div className={`avatar p${index % 4} ${you ? 'you' : ''} ${seat.online ? '' : 'offline'}`} style={size ? ({ '--size': `${size}px` } as React.CSSProperties) : undefined}>
      {seat.name.slice(0, 1).toUpperCase()}
    </div>
  );
}

/** Phones share invite links through the system share sheet; computers copy them. */
export const SHARE_INVITES = typeof navigator !== 'undefined' && !!navigator.share && matchMedia('(pointer: coarse)').matches;

export async function shareInvite(code: string, url: string): Promise<'shared' | 'copied' | 'none'> {
  const data = { title: 'Join my Uncommon Knowledge game', text: `Play Uncommon Knowledge with me (code ${code})`, url };
  if (SHARE_INVITES) {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'none';
    }
  }
  return (await copyText(url)) ? 'copied' : 'none';
}

export function copyText(text: string): Promise<boolean> {
  return navigator.clipboard
    .writeText(text)
    .then(() => true)
    .catch(() => false);
}

export function Modal({ open, onClose, children, wide }: { open: boolean; onClose?: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className={`panel modal ${wide ? 'wide' : ''}`}
            initial={{ y: 24, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 12, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.2, 0.8, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Seg<T extends string | number>({ value, options, onChange, disabled }: { value: T; options: [T, string][]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div className={`seg ${disabled ? 'off' : ''}`}>
      {options.map(([v, label]) => (
        <button key={String(v)} className={v === value ? 'on' : ''} disabled={disabled} onClick={() => onChange(v)}>
          {v === value && <motion.span layoutId={`pill-${options.map((o) => o[0]).join()}`} className="pill" transition={{ duration: 0.25 }} />}
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

/** Lives are Oddie's feathers. */
export function Feathers({ lives, max = MAX_LIVES }: { lives: number; max?: number }) {
  return (
    <span className="feathers" aria-label={`${lives} ${lives === 1 ? 'life' : 'lives'}`}>
      {Array.from({ length: Math.max(lives, Math.min(max, 3)) }, (_, i) => (
        <Feather key={i} on={i < lives} />
      ))}
    </span>
  );
}

export function Feather({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 16 24" className={`feather ${on ? 'on' : 'off'}`} aria-hidden>
      <path d="M8 1 C14 6 15 14 8 21 C1 14 2 6 8 1 Z" />
      <path d="M8 4 L8 23" className="quill" />
    </svg>
  );
}

export function TierBadge({ tier, points }: { tier: Tier; points?: boolean }) {
  return (
    <span className={`tier-badge ${tier}`}>
      {TIER_LABEL[tier]}
      {points && <b>+{TIER_POINTS[tier]}</b>}
    </span>
  );
}

export function Rules() {
  return (
    <div className="rules">
      <h2 className="serif">How to play</h2>
      <p>
        Each round asks for one thing from a list, like <i>Name a US state</i>. Players take turns giving an answer nobody has said yet. The
        less common your answer, the more it scores.
      </p>
      <h3>Rarity</h3>
      <ul className="tier-list">
        {(['common', 'uncommon', 'rare', 'legendary'] as Tier[]).map((t) => (
          <li key={t}>
            <TierBadge tier={t} />
            <span>
              {
                {
                  common: 'what most people think of first',
                  uncommon: 'a step off the beaten path',
                  rare: 'hardly anyone gets here',
                  legendary: 'the deep cuts: Uncommon Knowledge!',
                }[t]
              }
            </span>
            <b>{TIER_POINTS[t]}</b>
          </li>
        ))}
      </ul>
      <p className="dim small">
        Rarity is measured against the other answers to the same question, so Delaware is Legendary among the states, while Ohio is only
        Uncommon. When a round ends you see every answer and how rare it was.
      </p>
      <h3>The clock</h3>
      <ul>
        <li>Every turn has a timer. A wrong or repeated answer only costs you time, so keep guessing.</li>
        <li>If time runs out, you lose a life (one of Oddie's feathers). Lose them all and you're out, but your score still counts.</li>
        <li>Every {LIFE_EVERY} points earns a feather back, up to {MAX_LIVES}.</li>
      </ul>
      <h3>Winning</h3>
      <p>The game ends after the last question, or when everyone is out of feathers. The highest score wins.</p>
    </div>
  );
}
