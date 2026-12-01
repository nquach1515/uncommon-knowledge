import { AnimatePresence, motion } from 'framer-motion';
import { ReactNode } from 'react';
import { DAILY_SECONDS } from '../game/daily';
import { LIFE_EVERY, MAX_LIVES } from '../game/engine';
import { Tier, TIER_LABEL, TIER_POINTS, TIERS } from '../game/rarity';
import { SeatView } from '../net/protocol';

/** A player's mark: their initial on a block of their seat's color. */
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
  const data = { title: 'Join my Uncommon Knowledge game', text: `Play block-game trivia with me in Uncommon Knowledge (code ${code})`, url };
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

/** A row of choices, like slots; the chosen one is outlined. */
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

/** Lives are pixel hearts. */
export function Hearts({ lives, max = MAX_LIVES }: { lives: number; max?: number }) {
  return (
    <span className="hearts" aria-label={`${lives} ${lives === 1 ? 'heart' : 'hearts'}`}>
      {Array.from({ length: Math.max(lives, Math.min(max, 3)) }, (_, i) => (
        <svg key={i} viewBox="0 0 7 6" className={`heart ${i < lives ? 'on' : 'off'}`} shapeRendering="crispEdges" aria-hidden>
          <path className="edge" d="M1 0h2v1h1v-1h2v1h1v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1v-2h1z" />
          <path className="fill" d="M1 1h2v1h1v-1h2v2h-1v1h-1v1h-1v-1h-1v-1h-1z" />
          <rect className="shine" x="1" y="1" width="1" height="1" />
        </svg>
      ))}
    </span>
  );
}

/** A badge for a rarity tier, in its ore's color. */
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
      <div className="eyebrow">Guide</div>
      <h2>How to play</h2>
      <p>
        Every round asks for something from the blocky world, like <b>a mob that never attacks</b>. Players take turns naming one nobody has named yet.
        The rarer your answer, the more it scores.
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
                    common: 'what everyone thinks of first',
                    uncommon: 'a step off the beaten path',
                    rare: 'hardly anyone digs this deep',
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
        Rarity is measured against the other answers to the same question, so Nether Gold is Legendary among the ores while Diamond is Common.
        When a round ends you see the whole list and how rare each answer was.
      </p>
      <h3>The clock</h3>
      <ul>
        <li>Every turn has a timer. A wrong or repeated answer only costs you time, so keep guessing.</li>
        <li>If time runs out, you lose a heart. Lose them all and you're out, but your score still counts.</li>
        <li>
          Every {LIFE_EVERY} points earns a heart back, up to {MAX_LIVES}.
        </li>
      </ul>
      <h3>Winning</h3>
      <p>The game ends after the last round, or when everyone is out of hearts. The highest score wins.</p>
      <h3>The Daily Dig</h3>
      <p>
        Everyone gets the same five questions each day. You get one answer per question and {DAILY_SECONDS} seconds for each. Make it a rare one: the best
        possible score is 500.
      </p>
    </div>
  );
}
