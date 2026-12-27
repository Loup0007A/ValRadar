import { ItemSprite } from '@/components/pixel/ItemIcon';
import { categoryColor } from '@/components/pixel/categoryColors';
import type { Category } from '@/domain/category';
import type { Echo, Ring, Sector } from '@/domain/radar';
import styles from './RadarScreen.module.css';

const SWEEP_SECONDS = 7;
/** Rayon du cadran et de l'anneau gradué qui l'entoure, dans l'unité du dessin. */
const DISC = 100;
const RIM = 118;
/** Longueur maximale de l'arc sur lequel s'écrit un nom : au-delà d'un demi-tour, il se retourne. */
const MAX_LABEL_TURN = 0.45;
const TICKS = Array.from({ length: 72 }, (_, index) => index / 72);

const at = (turn: number, radius: number): string => {
  const angle = turn * Math.PI * 2;
  return `${Math.sin(angle) * radius} ${-Math.cos(angle) * radius}`;
};
const arc = (start: number, end: number, radius: number): string =>
  `M${at(start, radius)}A${radius} ${radius} 0 ${end - start > 0.5 ? 1 : 0} 1 ${at(end, radius)}`;

interface RadarScreenProps {
  echoes: readonly Echo[];
  sectors: readonly Sector[];
  rings: readonly Ring[];
  ringLabel: (value: number) => string;
  describe: (echo: Echo) => string;
  selectedId: string;
  onSelect: (id: string) => void;
  /** Un secteur du cadran a été touché. */
  onSector: (category: Category) => void;
}

export function RadarScreen(props: RadarScreenProps) {
  const { echoes, sectors, rings, ringLabel, describe, selectedId, onSelect, onSector } = props;
  return (
    <div className={styles.case}>
      <div className={styles.screen} style={{ '--sweep': `${SWEEP_SECONDS}s` }}>
        <Dial sectors={sectors} rings={rings} ringLabel={ringLabel} onSector={onSector} />
        <div className={styles.disc}>
          <div className={styles.sweep} />
          <span className={styles.pulse} />
          <ul>
            {echoes.map((echo) => {
              const { id, item, x, y, turn, weight, value } = echo;
              const isSelected = id === selectedId;
              return (
                <li
                  key={id}
                  className={`${styles.echo} ${isSelected ? styles.locked : ''}`}
                  style={{
                    left: `${50 + x * 50}%`,
                    top: `${50 + y * 50}%`,
                    // L'écho s'allume au passage du faisceau.
                    '--delay': `${(turn - 1) * SWEEP_SECONDS}s`,
                    '--halo': categoryColor(echo.category),
                  }}
                >
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`${item.name}, ${describe(echo)}`}
                    data-trend={value < 0 ? 'down' : 'up'}
                    onClick={() => {
                      onSelect(isSelected ? '' : id);
                    }}
                  >
                    <ItemSprite material={item.material} size={18 + Math.round(weight * 3) * 6} />
                  </button>
                  <span className={styles.tag}>
                    <strong>{item.name}</strong>
                    {describe(echo)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

type DialProps = Pick<RadarScreenProps, 'sectors' | 'rings' | 'ringLabel' | 'onSector'>;

/** Le menu « Secteur » fait la même chose que l'anneau, pour le clavier et les lecteurs d'écran. */
function Dial({ sectors, rings, ringLabel, onSector }: DialProps) {
  return (
    <svg className={styles.dial} viewBox={`${-RIM} ${-RIM} ${RIM * 2} ${RIM * 2}`} aria-hidden>
      <circle className={styles.bezel} r={RIM - 1} />
      <circle className={styles.glass} r={DISC} />
      <g className={styles.ticks}>
        {TICKS.map((turn, index) => (
          <path
            key={turn}
            d={`M${at(turn, DISC)}L${at(turn, DISC - (index % 6 === 0 ? 5 : 2.5))}`}
          />
        ))}
      </g>
      <g className={styles.grid}>
        {rings.map(({ value, radius }) => (
          <circle key={value} r={radius * DISC} />
        ))}
        {sectors.length > 1 &&
          sectors.map(({ category, start }) => (
            <path key={category} d={`M${at(start, 9)}L${at(start, DISC)}`} />
          ))}
      </g>
      {sectors.map(({ category, start, end }) => {
        // Seul sur le cadran, un secteur porte son nom tout en haut.
        const middle = sectors.length === 1 ? 0 : (start + end) / 2;
        const half = Math.min((end - start) / 2, MAX_LABEL_TURN / 2);
        const [left, right] = [middle - half, middle + half];
        // En bas du cadran, le texte repart dans l'autre sens pour rester à l'endroit.
        const isBelow = middle > 0.25 && middle < 0.75;
        const id = `radar-${category}`;
        const [from, to] = [start + 0.004, end - 0.004];
        return (
          <g
            key={category}
            className={styles.wedge}
            onClick={() => {
              onSector(category);
            }}
          >
            <path
              d={arc(from, to, DISC + 2.5)}
              className={styles.sector}
              style={{ stroke: categoryColor(category) }}
            />
            <path
              id={id}
              fill="none"
              d={
                isBelow
                  ? `M${at(right, RIM - 4.5)}A${RIM - 4.5} ${RIM - 4.5} 0 0 0 ${at(left, RIM - 4.5)}`
                  : arc(left, right, RIM - 11)
              }
            />
            <text className={styles.category}>
              <textPath href={`#${id}`} startOffset="50%">
                {category}
              </textPath>
            </text>
          </g>
        );
      })}
      {rings.map(({ value, radius }) => (
        <text key={value} className={styles.ring} y={-radius * DISC + 2.5}>
          {ringLabel(value)}
        </text>
      ))}
    </svg>
  );
}
