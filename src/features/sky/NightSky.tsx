import { Link } from 'react-router';
import { profilePath } from '@/components/PlayerLink';
import type { FacetName } from '@/domain/playerShape';
import type { Constellation, Star } from '@/domain/sky';
import styles from './NightSky.module.css';

/** Seules les étoiles les plus brillantes portent leur nom en permanence. */
const NAMED_COUNT = 3;
const VIEW = { width: 1000, height: 620 };

interface NightSkyProps {
  sky: readonly Constellation[];
  /** Constellation mise en avant ; null pour tout le ciel. */
  facet: FacetName | null;
  target: Star | null;
}

export function NightSky({ sky, facet, target }: NightSkyProps) {
  return (
    <div className={styles.frame}>
      <div className={styles.sky}>
        <div className={styles.aurora} aria-hidden />
        <span className={styles.shooting} aria-hidden />
        <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} aria-hidden>
          {sky.map(({ facet: name, x, y, figure }) => (
            <g key={name} className={facet && facet !== name ? styles.faded : undefined}>
              <polyline
                points={figure
                  .map((star) => `${star.x * VIEW.width},${star.y * VIEW.height}`)
                  .join(' ')}
              />
              <text x={x * VIEW.width} y={y * VIEW.height}>
                {name}
              </text>
            </g>
          ))}
        </svg>
        <ul>
          {sky.flatMap(({ facet: name, stars }) =>
            stars.map((star, rank) => (
              <StarLink
                key={star.name}
                star={star}
                isNamed={rank < NAMED_COUNT}
                isFaded={facet !== null && facet !== name}
                isTarget={star === target}
              />
            )),
          )}
        </ul>
      </div>
    </div>
  );
}

interface StarLinkProps {
  star: Star;
  isNamed: boolean;
  isFaded: boolean;
  isTarget: boolean;
}

function StarLink({ star: { name, score, x, y }, isNamed, isFaded, isTarget }: StarLinkProps) {
  const size = 3 + Math.round((score / 100) ** 1.5 * 5) * 2;
  const classes = [
    styles.star,
    isNamed && styles.named,
    isFaded && styles.faded,
    isTarget && styles.target,
  ];
  return (
    <li
      className={classes.filter(Boolean).join(' ')}
      style={{
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        '--size': `${size}px`,
        '--twinkle': `${-((x * 7919) % 5)}s`,
      }}
    >
      <Link to={profilePath(name)}>
        <span>{name}</span>
      </Link>
    </li>
  );
}
