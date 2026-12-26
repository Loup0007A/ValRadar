import { categoryColor } from '@/components/pixel/categoryColors';
import type { Category } from '@/domain/category';
import type { Sky } from '@/domain/weather';
import styles from './SkyScene.module.css';

const CLOUD = 'M6 2h6v1h4v1h3v1h3v3h1v2H1V8h1V6h2V4h2z';

/** Petit paysage en pixels ; les collines ont la couleur de la catégorie. */
export function SkyScene({ sky, category }: { sky: Sky; category: Category }) {
  const clouds = { soleil: 0, eclaircies: 1, pluie: 2, orage: 3, brouillard: 0 }[sky];
  return (
    <div className={`${styles.scene} ${styles[sky]}`} aria-hidden>
      <svg viewBox="0 0 96 40" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges">
        {(sky === 'soleil' || sky === 'eclaircies') && (
          <g className={styles.sun}>
            <path fill="#ffd95e" d="M68 6h8v1h1v8h-1v1h-8v-1h-1V7h1z" />
            <path
              fill="#ffe9a3"
              d="M71 1h2v3h-2zM71 18h2v3h-2zM62 10h3v2h-3zM79 10h3v2h-3zM65 4h2v2h-2zM77 4h2v2h-2zM65 16h2v2h-2zM77 16h2v2h-2z"
            />
          </g>
        )}
        {Array.from({ length: clouds }, (_, index) => (
          <path
            key={index}
            className={styles.cloud}
            style={{ '--start': `${-index * 9}s` }}
            transform={`translate(${8 + index * 27} ${3 + (index % 2) * 5})`}
            d={CLOUD}
          />
        ))}
        {sky === 'orage' && (
          <path className={styles.bolt} fill="#ffe36e" d="M48 13h5l-2 5h4l-8 11 2-8h-4z" />
        )}
        <g fill={categoryColor(category)}>
          <path opacity="0.45" d="M0 30h8v-2h10v-2h14v2h9v2h14v-3h12v-2h13v2h9v2h7v11H0z" />
          <path d="M0 34h14v-2h16v2h20v-1h18v2h14v-2h14v7H0z" />
        </g>
      </svg>
    </div>
  );
}
