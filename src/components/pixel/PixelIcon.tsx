import styles from './PixelIcon.module.css';
import { SPRITES, type SpriteName } from './sprites';

const FIXED_COLORS: Record<string, string> = {
  s: '#a9793f',
  t: '#6d4a24',
  w: '#eef3ef',
  x: '#74807c',
  y: '#56615e',
};

/** Regroupe les pixels de même teinte en un seul tracé. */
const PATHS = Object.fromEntries(
  Object.entries(SPRITES).map(([name, sprite]) => {
    const paths: Record<string, string> = {};
    sprite
      .trim()
      .split('\n')
      .forEach((row, y) => {
        for (const { 0: run, index } of row.matchAll(/([^.])\1*/g)) {
          const shade = run.charAt(0);
          paths[shade] = `${paths[shade] ?? ''}M${index} ${y}h${run.length}v1h-${run.length}z`;
        }
      });
    return [name, paths];
  }),
) as Record<SpriteName, Record<string, string>>;

interface PixelIconProps {
  name: SpriteName;
  /** Un multiple de 12 garde des pixels nets. */
  size?: number;
  color?: string;
}

export function PixelIcon({ name, size = 24, color = 'currentColor' }: PixelIconProps) {
  const shades: Record<string, string> = {
    ...FIXED_COLORS,
    a: color,
    b: `color-mix(in srgb, ${color}, white 32%)`,
    c: `color-mix(in srgb, ${color}, black 34%)`,
  };
  return (
    <svg
      className={styles.icon}
      width={size}
      height={size}
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      aria-hidden
    >
      {Object.entries(PATHS[name]).map(([shade, path]) => (
        <path key={shade} d={path} style={{ fill: shades[shade] }} />
      ))}
    </svg>
  );
}
