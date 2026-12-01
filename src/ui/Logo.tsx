/*
 * The title, built from blocks: each pixel of each letter is a stone cube, its face textured and its side stepped back
 * in shadow. On narrow screens the two words stack.
 */
import { TEX } from './textures';

const GLYPHS: Record<string, string[]> = {
  D: ['XXXX.', 'X...X', 'X...X', 'X...X', 'X...X', 'XXXX.'],
  E: ['XXXXX', 'X....', 'XXXX.', 'X....', 'X....', 'XXXXX'],
  P: ['XXXX.', 'X...X', 'X...X', 'XXXX.', 'X....', 'X....'],
  I: ['XXX', '.X.', '.X.', '.X.', '.X.', 'XXX'],
  G: ['.XXXX', 'X....', 'X..XX', 'X...X', 'X...X', '.XXX.'],
  ' ': ['.', '.', '.', '.', '.', '.'],
};
const ROWS = 6;
const DEPTH = 0.42;

function word(text: string, x0: number) {
  const cells: [number, number][] = [];
  let x = x0;
  for (const ch of text) {
    const g = GLYPHS[ch];
    g.forEach((row, y) => [...row].forEach((c, i) => c === 'X' && cells.push([x + i, y])));
    x += g[0].length + 1;
  }
  return { cells, width: x - x0 - 1 };
}

function Blocks({ lines }: { lines: string[] }) {
  const words = lines.map((l) => word(l, 0));
  const width = Math.max(...words.map((w) => w.width));
  const cells = words.flatMap((w, row) => w.cells.map(([x, y]) => [x + (width - w.width) / 2, y + row * (ROWS + 1.6)] as [number, number]));
  const height = lines.length * ROWS + (lines.length - 1) * 1.6;
  return (
    <svg className="logo-blocks" viewBox={`-0.2 -0.2 ${width + DEPTH + 0.4} ${height + DEPTH + 0.4}`} shapeRendering="crispEdges" aria-hidden>
      <defs>
        <pattern id="logo-stone" width="1" height="1" patternUnits="userSpaceOnUse">
          <image href={TEX.stone} width="1" height="1" style={{ imageRendering: 'pixelated' }} />
        </pattern>
      </defs>
      {/* the sides first, stepped back and down, then the faces over them */}
      {cells.map(([x, y], k) => (
        <rect key={`s${k}`} x={x + DEPTH} y={y + DEPTH} width={1} height={1} className="logo-side" />
      ))}
      {cells.map(([x, y], k) => (
        <rect key={`d${k}`} x={x + DEPTH / 2} y={y + DEPTH / 2} width={1} height={1} className="logo-mid" />
      ))}
      {cells.map(([x, y], k) => (
        <rect key={`f${k}`} x={x} y={y} width={1} height={1} fill="url(#logo-stone)" />
      ))}
      {cells.map(([x, y], k) => (
        <rect key={`e${k}`} x={x} y={y} width={1} height={1} className="logo-edge" />
      ))}
    </svg>
  );
}

export function Logo() {
  return (
    <>
      <span className="logo-wide">
        <Blocks lines={['DEEP DIG']} />
      </span>
      <span className="logo-narrow">
        <Blocks lines={['DEEP', 'DIG']} />
      </span>
    </>
  );
}
