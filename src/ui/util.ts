export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const pad = (n: number, w = 2) => String(n).padStart(w, '0');
