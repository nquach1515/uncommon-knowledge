/** Quiet, synthesised 8-bit sounds: a chime that climbs with rarity, a soft tick as time runs low, a thud when it runs out. */
import type { Tier } from '../game/rarity';

let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return localStorage.getItem('uk-muted') === '1';
  } catch {
    return false;
  }
})();

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  try {
    localStorage.setItem('uk-muted', m ? '1' : '0');
  } catch {
    /* ignore */
  }
}

function audio(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function note(a: AudioContext, freq: number, at: number, dur: number, vol: number, type: OscillatorType = 'sine') {
  const o = a.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  const g = a.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(a.destination);
  o.start(at);
  o.stop(at + dur + 0.05);
}

const CHIMES: Record<Tier, number[]> = {
  common: [440],
  uncommon: [523, 659],
  rare: [523, 659, 784],
  legendary: [523, 659, 784, 1047, 1319],
};

export function chime(tier: Tier) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  CHIMES[tier].forEach((f, i) => note(a, f, t + i * 0.08, 0.22, 0.016, 'square'));
}

export function tick() {
  const a = audio();
  if (!a) return;
  note(a, 1200, a.currentTime, 0.06, 0.02, 'triangle');
}

export function buzz() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  note(a, 196, t, 0.35, 0.05, 'triangle');
  note(a, 147, t + 0.12, 0.45, 0.05, 'triangle');
}

export function nope() {
  const a = audio();
  if (!a) return;
  note(a, 260, a.currentTime, 0.12, 0.03, 'square');
}

export function yourTurn() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  note(a, 660, t, 0.15, 0.016, 'square');
  note(a, 880, t + 0.1, 0.2, 0.014, 'square');
}

export function fanfare() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  [523, 659, 784, 1047].forEach((f, i) => note(a, f, t + i * 0.1, 0.25, 0.016, 'square'));
}
