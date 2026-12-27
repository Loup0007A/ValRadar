import { useEffect, useRef, type ReactNode } from 'react';
import type { FacetName } from '@/domain/playerShape';
import { linkStars, type Constellation, type Star } from '@/domain/sky';
import styles from './NightSky.module.css';

/** Seules les étoiles les plus brillantes portent leur nom en permanence, plus nombreuses de près. */
const NAMED_COUNT = { far: 3, near: 7 };
const VIEW = { width: 1000, height: 620 };
/** Du centre d'une constellation à son nom, en fraction du ciel. */
const TITLE_RISE = 0.215;

interface Point {
  x: number;
  y: number;
}
interface Camera extends Point {
  zoom: number;
}
const WHOLE_SKY: Camera = { x: 0.5, y: 0.5, zoom: 1 };
const closeUp = ({ x, y }: Constellation): Camera => ({ x, y: y - 0.02, zoom: 2.1 });
const project = ({ x, y }: Point, camera: Camera): Point => ({
  x: 0.5 + (x - camera.x) * camera.zoom,
  y: 0.5 + (y - camera.y) * camera.zoom,
});
const toStyle = ({ x, y }: Point) => ({ left: `${x * 100}%`, top: `${y * 100}%` });
const toPoints = (stars: readonly Star[]) =>
  stars.map(({ x, y }) => `${x * VIEW.width},${y * VIEW.height}`).join(' ');

interface NightSkyProps {
  sky: readonly Constellation[];
  /** Constellation vue de près ; null pour tout le ciel. */
  facet: FacetName | null;
  onFacet: (facet: FacetName) => void;
  /** Étoile entourée. */
  target: Star | null;
  onSelect: (star: Star) => void;
  /** Étoiles d'une même guilde, reliées entre elles ; null sans guilde choisie. */
  crew: readonly Star[] | null;
  /** Fiche posée sur le ciel, du côté opposé à l'étoile entourée. */
  children: ReactNode;
}

export function NightSky(props: NightSkyProps) {
  const { sky, facet, onFacet, target, onSelect, crew, children } = props;
  const frame = useRef<HTMLDivElement>(null);
  const focused = sky.find((constellation) => constellation.facet === facet);
  const camera = focused ? closeUp(focused) : WHOLE_SKY;
  const targetX = target ? project(target, camera).x : null;

  // Sur petit écran, le ciel dépasse du cadre : on y amène ce que le visiteur a choisi.
  const wantedX = targetX ?? (focused ? 0.5 : null);
  useEffect(() => {
    const box = frame.current;
    if (!box || wantedX === null) return;
    box.scrollTo({ left: wantedX * box.scrollWidth - box.clientWidth / 2, behavior: 'smooth' });
  }, [wantedX]);

  const { zoom } = camera;
  const shift = `${(0.5 - camera.x * zoom) * VIEW.width}px, ${(0.5 - camera.y * zoom) * VIEW.height}px`;
  return (
    <div className={styles.window}>
      <div ref={frame} className={styles.frame}>
        <div className={styles.sky}>
          <div className={styles.aurora} aria-hidden />
          <div className={styles.shower} aria-hidden>
            <span />
            <span />
            <span />
          </div>
          <svg viewBox={`0 0 ${VIEW.width} ${VIEW.height}`} aria-hidden>
            <g className={styles.lines} style={{ transform: `translate(${shift}) scale(${zoom})` }}>
              {sky.map(({ facet: name, figure }) => (
                <polyline
                  key={name}
                  className={crew ? styles.faded : undefined}
                  points={toPoints(figure)}
                />
              ))}
              {crew && <polyline className={styles.crew} points={toPoints(linkStars(crew))} />}
            </g>
          </svg>
          {sky.map((constellation) => (
            <button
              key={constellation.facet}
              type="button"
              className={styles.title}
              style={toStyle(
                project({ x: constellation.x, y: constellation.y - TITLE_RISE }, camera),
              )}
              aria-pressed={constellation === focused}
              hidden={focused !== undefined && constellation !== focused}
              onClick={() => {
                onFacet(constellation.facet);
              }}
            >
              {constellation.facet}
            </button>
          ))}
          <ul>
            {sky.flatMap((constellation) =>
              constellation.stars.map((star, rank) => (
                <StarButton
                  key={star.name}
                  star={star}
                  position={project(star, camera)}
                  isNamed={
                    crew
                      ? crew.includes(star)
                      : rank < (focused ? NAMED_COUNT.near : NAMED_COUNT.far)
                  }
                  isGolden={rank < NAMED_COUNT.far}
                  isFaded={crew !== null && !crew.includes(star)}
                  isAway={focused !== undefined && constellation !== focused}
                  isTarget={star === target}
                  onSelect={onSelect}
                />
              )),
            )}
          </ul>
        </div>
      </div>
      {children && (
        <div className={styles.card} data-side={(targetX ?? 0) > 0.5 ? 'left' : 'right'}>
          {children}
        </div>
      )}
    </div>
  );
}

interface StarButtonProps {
  star: Star;
  position: Point;
  isNamed: boolean;
  isGolden: boolean;
  isFaded: boolean;
  /** Hors du champ, dans une autre constellation que celle vue de près. */
  isAway: boolean;
  isTarget: boolean;
  onSelect: (star: Star) => void;
}

function StarButton(props: StarButtonProps) {
  const { star, position, isNamed, isGolden, isFaded, isAway, isTarget, onSelect } = props;
  const size = 3 + Math.round((star.score / 100) ** 1.5 * 5) * 2;
  const classes = [
    styles.star,
    isGolden && styles.golden,
    isNamed && styles.named,
    isFaded && styles.faded,
    isAway && styles.away,
    isTarget && styles.target,
  ];
  return (
    <li
      className={classes.filter(Boolean).join(' ')}
      style={{
        ...toStyle(position),
        '--size': `${size}px`,
        '--twinkle': `${-((star.x * 7919) % 5)}s`,
      }}
    >
      <button
        type="button"
        onClick={() => {
          onSelect(star);
        }}
      >
        <span>{star.name}</span>
      </button>
    </li>
  );
}
