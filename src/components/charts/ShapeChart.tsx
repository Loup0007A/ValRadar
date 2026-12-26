import type { Facet } from '@/domain/playerShape';
import { formatNumber } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import { DataTable } from './DataTable';
import styles from './ShapeChart.module.css';

export interface Shape {
  name: string;
  facets: readonly Facet[];
}

const COLORS = ['var(--chart)', '#c98500'];
const LEVELS = [25, 50, 75, 100];
const RADIUS = 78;

/** Un ou deux joueurs sur une étoile : plus la forme est large, plus il est haut dans les classements. */
export function ShapeChart({ shapes }: { shapes: readonly Shape[] }) {
  const labels = shapes[0]?.facets.map(({ label }) => label) ?? [];
  const at = (index: number, score: number) => {
    const angle = (index / labels.length) * Math.PI * 2;
    const radius = (score / 100) * RADIUS;
    return [Math.sin(angle) * radius, -Math.cos(angle) * radius] as const;
  };
  const outline = (scores: readonly number[]) =>
    scores.map((score, index) => at(index, score).join(' ')).join(' ');

  return (
    <figure className={styles.figure}>
      <svg
        viewBox="-130 -100 260 200"
        role="img"
        aria-label={`Points forts de ${shapes.map(({ name }) => name).join(' et ')}`}
      >
        {LEVELS.map((level) => (
          <polygon key={level} className={styles.grid} points={outline(labels.map(() => level))} />
        ))}
        {labels.map((label, index) => {
          const [x, y] = at(index, 100);
          const [labelX, labelY] = at(index, 114);
          return (
            <g key={label}>
              <line className={styles.grid} x2={x} y2={y} />
              <text
                className={styles.label}
                x={labelX}
                y={labelY + 3}
                textAnchor={Math.abs(labelX) < 1 ? 'middle' : labelX > 0 ? 'start' : 'end'}
              >
                {label}
              </text>
            </g>
          );
        })}
        {shapes.map(({ name, facets }, index) => (
          <g key={name} style={{ color: COLORS[index] }}>
            <polygon className={styles.shape} points={outline(facets.map(({ score }) => score))} />
            {facets.map(({ label, score }, facet) => {
              const [x, y] = at(facet, score);
              return (
                <circle key={label} className={styles.point} cx={x} cy={y} r={3.5}>
                  <title>{`${name}, ${label} : ${formatNumber(Math.round(score))} sur 100`}</title>
                </circle>
              );
            })}
          </g>
        ))}
      </svg>
      <figcaption>
        {shapes.length > 1 && (
          <ul className={styles.legend}>
            {shapes.map(({ name }, index) => (
              <li key={name}>
                <span style={{ background: COLORS[index] }} />
                {name}
              </li>
            ))}
          </ul>
        )}
        <p className={ui.muted}>
          100 : premier partout. 0 : hors des 100 premiers dans tous les classements concernés.
        </p>
      </figcaption>
      <DataTable
        headings={['Facette', ...shapes.map(({ name }) => name)]}
        rows={labels.map((label, index) => [
          label,
          ...shapes.map(({ facets }) => formatNumber(Math.round(facets[index]?.score ?? 0))),
        ])}
      />
    </figure>
  );
}
