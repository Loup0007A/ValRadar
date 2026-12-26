import styles from './Barometer.module.css';

const RADIUS = 100;
const BANDS = [
  { color: '#e8b53d', from: 0, to: 0.1 },
  { color: '#8fb8c9', from: 0.1, to: 0.32 },
  { color: '#4a83b8', from: 0.32, to: 0.6 },
  { color: '#7a5aa8', from: 0.6, to: 1 },
];
const TICKS = Array.from({ length: 21 }, (_, index) => index / 20);

/** Demi-cercle : 0 à gauche, 1 à droite. */
const at = (value: number, radius: number): string =>
  `${-Math.cos(value * Math.PI) * radius} ${-Math.sin(value * Math.PI) * radius}`;

function describe(tension: number): string {
  if (tension < 0.1) return "Marché d'acheteurs";
  if (tension < 0.32) return 'Marché équilibré';
  return tension < 0.6 ? 'Marché tendu' : 'Marché de vendeurs';
}

export function Barometer({ tension }: { tension: number }) {
  return (
    <figure className={styles.barometer}>
      <svg viewBox="-125 -122 250 150" aria-hidden>
        <path className={styles.face} d={`M${at(0, 118)}A118 118 0 0 1 ${at(1, 118)}V24H-118z`} />
        {BANDS.map(({ color, from, to }) => (
          <path
            key={color}
            fill="none"
            stroke={color}
            strokeWidth="14"
            d={`M${at(from + 0.004, RADIUS)}A${RADIUS} ${RADIUS} 0 0 1 ${at(to - 0.004, RADIUS)}`}
          />
        ))}
        {TICKS.map((tick, index) => (
          <path
            key={tick}
            className={styles.tick}
            d={`M${at(tick, 88)}L${at(tick, index % 5 === 0 ? 76 : 82)}`}
          />
        ))}
        <text x="-88" y="18">
          Acheteurs
        </text>
        <text x="88" y="18">
          Vendeurs
        </text>
        <g className={styles.needle} style={{ rotate: `${(tension - 0.5) * 180}deg` }}>
          <path d="M-4 0 0 -84 4 0z" />
        </g>
        <circle className={styles.hub} r="9" />
      </svg>
      <figcaption>{describe(tension)}</figcaption>
    </figure>
  );
}
