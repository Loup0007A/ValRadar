import { useEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { Island } from '@/domain/archipelago';
import { formatCompactMoney, plural } from '@/lib/format';
import { getSeason } from '@/lib/season';
import ui from '@/styles/ui.module.css';
import { Boat } from './Boat';
import { drawIsland } from './islandSprite';
import { MiniMap, type Viewport } from './MiniMap';
import styles from './World.module.css';

const WORLD = { width: 900, height: 620 };
/** Des agrandissements entiers gardent des pixels nets. */
const ZOOMS = [1, 2, 3];
const SECONDS_PER_STOP = 3;

interface WorldProps {
  islands: readonly Island[];
  /** Îles mises en avant ; null sans filtre. */
  found: readonly Island[] | null;
  selected: Island | null;
  badges: ReadonlyMap<string, string> | null;
  /** Commerçants à relier, dans l'ordre de visite. */
  route: readonly string[];
  onSelect: (name: string) => void;
}

export function World({ islands, found, selected, badges, route, onSelect }: WorldProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(() => (window.innerWidth < 700 ? 1 : 2));
  const [viewport, updateViewport] = useViewport(frame);
  const [width, height] = [WORLD.width * zoom, WORLD.height * zoom];
  const focus = selected ?? found?.[0];
  const [focusX, focusY] = [focus?.x ?? 0.5, focus?.y ?? 0.5];

  const sprites = useMemo(() => {
    const snow = getSeason(new Date()) === 'christmas';
    return new Map(islands.map((island) => [island, drawIsland(island, snow)]));
  }, [islands]);

  const centerOn = (x: number, y: number, behavior: ScrollBehavior) => {
    const element = frame.current;
    element?.scrollTo({
      left: x * element.scrollWidth - element.clientWidth / 2,
      top: y * element.scrollHeight - element.clientHeight / 2,
      behavior,
    });
  };
  useEffect(() => {
    centerOn(focusX, focusY, prefersReducedMotion() ? 'auto' : 'smooth');
  }, [focusX, focusY, zoom]);

  const stops = route.flatMap((name) => {
    const island = islands.find(({ merchant }) => merchant.name === name);
    return island ? [`${island.x * width} ${island.y * height}`] : [];
  });

  return (
    <div className={styles.map}>
      <div
        className={styles.frame}
        ref={frame}
        onPointerDown={dragToScroll}
        onScroll={updateViewport}
      >
        <div className={styles.sea} style={{ width, height }}>
          <div className={styles.traffic} aria-hidden>
            <Boat size={12 * zoom} />
            <Boat size={12 * zoom} />
            <Boat size={12 * zoom} />
          </div>
          {stops.length > 1 && (
            <Route path={`M${stops.join('L')}`} stops={stops.length} zoom={zoom} />
          )}
          <ul>
            {islands.map((island) => {
              const { merchant, x, y } = island;
              const sprite = sprites.get(island);
              const badge = badges?.get(merchant.name);
              const isDimmed = found !== null && !found.includes(island) && island !== selected;
              return (
                <li
                  key={merchant.name}
                  className={`${styles.island} ${isDimmed ? styles.dimmed : ''}`}
                  style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
                >
                  <button
                    type="button"
                    aria-pressed={island === selected}
                    onClick={() => {
                      onSelect(merchant.name);
                    }}
                  >
                    {badge && <span className={styles.badge}>{badge}</span>}
                    {sprite && (
                      <img
                        src={sprite.url}
                        alt=""
                        width={sprite.width * zoom}
                        height={sprite.height * zoom}
                        draggable={false}
                      />
                    )}
                    <span className={styles.name}>{merchant.name}</span>
                    <span className={styles.detail}>
                      {plural(merchant.shops.length, 'shop')}
                      {merchant.stockValue > 0 &&
                        `, ${formatCompactMoney(merchant.stockValue)} de stock`}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className={styles.zoom} role="group" aria-label="Zoom">
        {ZOOMS.map((value) => (
          <button
            key={value}
            type="button"
            className={ui.buttonQuiet}
            aria-pressed={zoom === value}
            onClick={() => {
              setZoom(value);
            }}
          >
            ×{value}
          </button>
        ))}
      </div>
      <MiniMap
        islands={islands}
        found={found}
        viewport={viewport}
        onTravel={(x, y) => {
          centerOn(x, y, 'auto');
        }}
      />
    </div>
  );
}

function Route({ path, stops, zoom }: { path: string; stops: number; zoom: number }) {
  return (
    <svg className={styles.route} aria-hidden>
      <path d={path} />
      {!prefersReducedMotion() && (
        <g>
          <Boat size={16 * zoom} />
          <animateMotion
            path={path}
            dur={`${stops * SECONDS_PER_STOP}s`}
            repeatCount="indefinite"
          />
        </g>
      )}
    </svg>
  );
}

const prefersReducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Partie visible de la carte, en fractions ; suit le défilement et la taille du cadre. */
function useViewport(frame: RefObject<HTMLDivElement | null>) {
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, width: 1, height: 1 });
  const update = () => {
    const element = frame.current;
    if (!element?.scrollWidth) return;
    setViewport({
      x: element.scrollLeft / element.scrollWidth,
      y: element.scrollTop / element.scrollHeight,
      width: element.clientWidth / element.scrollWidth,
      height: element.clientHeight / element.scrollHeight,
    });
  };
  useEffect(() => {
    if (!frame.current) return;
    const observer = new ResizeObserver(update);
    observer.observe(frame.current);
    return () => {
      observer.disconnect();
    };
  });
  return [viewport, update] as const;
}

const DRAG_THRESHOLD = 5;

/** Déplace la carte à la souris ; au doigt, le défilement du navigateur suffit. */
function dragToScroll(event: PointerEvent<HTMLDivElement>) {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  const frame = event.currentTarget;
  const start = {
    x: event.clientX,
    y: event.clientY,
    left: frame.scrollLeft,
    top: frame.scrollTop,
  };
  let isDragging = false;

  const move = ({ clientX, clientY }: globalThis.PointerEvent) => {
    const [dx, dy] = [clientX - start.x, clientY - start.y];
    isDragging ||= Math.hypot(dx, dy) > DRAG_THRESHOLD;
    if (isDragging) frame.scrollTo(start.left - dx, start.top - dy);
  };
  const stop = () => {
    window.removeEventListener('pointermove', move);
    if (!isDragging) return;
    // Relâcher après un glissement ne doit pas ouvrir l'île sous le curseur.
    const cancel = (click: MouseEvent) => {
      click.preventDefault();
      click.stopPropagation();
    };
    window.addEventListener('click', cancel, { capture: true, once: true });
    setTimeout(() => {
      window.removeEventListener('click', cancel, { capture: true });
    });
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', stop, { once: true });
}
