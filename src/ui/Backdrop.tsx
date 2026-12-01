/*
 * The world behind the menus: a 3D voxel landscape that slowly turns (world3d.ts, loaded on demand), over a sky
 * gradient. If WebGL isn't available, the sky alone stays.
 */
import { memo, useEffect, useRef } from 'react';

export const Backdrop = memo(function Backdrop() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stop: (() => void) | null = null;
    let gone = false;
    import('./world3d')
      .then(({ startWorld }) => {
        if (gone || !canvas.current) return;
        try {
          stop = startWorld(canvas.current);
          canvas.current.classList.add('ready');
        } catch {
          /* no WebGL: the sky is enough */
        }
      })
      .catch(() => {});
    return () => {
      gone = true;
      stop?.();
    };
  }, []);
  return (
    <div className="backdrop" aria-hidden>
      <div className="stars" />
      <canvas ref={canvas} className="world" />
      <div className="vignette" />
    </div>
  );
});
