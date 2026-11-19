import { AnimatePresence, motion } from 'framer-motion';
import { ReactNode } from 'react';
import { LIFE_EVERY, MAX_LIVES } from '../game/engine';
import { Tier, TIER_LABEL, TIER_POINTS, TIERS } from '../game/rarity';
import { SeatView } from '../net/protocol';

/** A player's mark: their initial in a ring of their seat's ink. */
export function Avatar({ seat, you, size, index }: { seat: Pick<SeatView, 'name' | 'online'>; you: boolean; size?: number; index: number }) {
  return (
    <span className={`mark s${index % 4} ${you ? 'you' : ''} ${seat.online ? '' : 'offline'}`} style={size ? ({ '--size': `${size}px` } as React.CSSProperties) : undefined}>
      {seat.name.slice(0, 1).toUpperCase()}
    </span>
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
            className={`sheet modal ${wide ? 'wide' : ''}`}
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 8, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** A row of choices, the chosen one circled in ink. */
export function Seg<T extends string | number>({ value, options, onChange, disabled }: { value: T; options: [T, string][]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div className={`choose ${disabled ? 'off' : ''}`}>
      {options.map(([v, label]) => (
        <button key={String(v)} className={v === value ? 'on' : ''} disabled={disabled} onClick={() => onChange(v)} aria-pressed={v === value}>
          {v === value && <motion.span layoutId={`ring-${options.map((o) => o[0]).join()}`} className="ring" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
          <span>{label}</span>
        </button>
      ))}
    </div>
  );
}

/** Lives are Oddie's feathers, drawn as quills. */
export function Feathers({ lives, max = MAX_LIVES }: { lives: number; max?: number }) {
  return (
    <span className="feathers" aria-label={`${lives} ${lives === 1 ? 'life' : 'lives'}`}>
      {Array.from({ length: Math.max(lives, Math.min(max, 3)) }, (_, i) => (
        <svg key={i} viewBox="0 0 10 22" className={`quill ${i < lives ? 'on' : 'off'}`} aria-hidden>
          <path d="M5 1 C9 5 9.5 12 5 18 C0.5 12 1 5 5 1 Z" />
          <path d="M5 4 L5 21" className="shaft" />
          <path d="M5 8 l2.4 -2 M5 11 l2.6 -2 M5 8 l-2.4 -2 M5 11 l-2.6 -2 M5 14 l2.2 -1.8 M5 14 l-2.2 -1.8" className="barbs" />
        </svg>
      ))}
    </span>
  );
}

/** A rubber stamp for a rarity tier. */
export function Stamp({ tier, points, big }: { tier: Tier; points?: boolean; big?: boolean }) {
  return (
    <span className={`stamp ${tier} ${big ? 'big' : ''}`}>
      {TIER_LABEL[tier]}
      {points && <b>{TIER_POINTS[tier]}</b>}
    </span>
  );
}

export function Rules() {
  return (
    <div className="rules">
      <div className="eyebrow">Notes for the reader</div>
      <h2>How to play</h2>
      <p>
        Each round names a subject, like <i>a US state</i>. Players take turns logging a sighting nobody has logged yet. The less common your
        answer, the more it scores.
      </p>
      <h3>Rarity</h3>
      <table className="rarity-table">
        <tbody>
          {TIERS.map((t) => (
            <tr key={t}>
              <td>
                <Stamp tier={t} />
              </td>
              <td>
                {
                  {
                    common: 'what most people think of first',
                    uncommon: 'a step off the beaten path',
                    rare: 'hardly anyone gets here',
                    legendary: 'the deep cuts: Uncommon Knowledge',
                  }[t]
                }
              </td>
              <td className="pts">{TIER_POINTS[t]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="aside">
        Rarity is measured against the other answers to the same question, so Delaware is Legendary among the states while Ohio is only
        Uncommon. When a round ends you see the whole checklist and how rare each answer was.
      </p>
      <h3>The clock</h3>
      <ul>
        <li>Every turn has a timer. A wrong or repeated answer only costs you time, so keep guessing.</li>
        <li>If time runs out, you lose a life: one of Oddie's feathers. Lose them all and you're out, but your score still counts.</li>
        <li>
          Every {LIFE_EVERY} points earns a feather back, up to {MAX_LIVES}.
        </li>
      </ul>
      <h3>Winning</h3>
      <p>The game ends after the last round, or when everyone is out of feathers. The highest score wins.</p>
    </div>
  );
}
