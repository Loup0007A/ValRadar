import type { PointerEvent } from 'react';
import type { Island } from '@/domain/archipelago';
import styles from './MiniMap.module.css';

export interface Viewport {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface MiniMapProps {
  islands: readonly Island[];
  found: readonly Island[] | null;
  /** Îles à relier, dans l'ordre de visite. */
  route: readonly Island[];
  viewport: Viewport;
  onTravel: (x: number, y: number) => void;
}

const VIEW = { width: 144, height: 99 };

/** Vue d'ensemble : cliquer ou glisser dessus déplace la grande carte. */
export function MiniMap({ islands, found, route, viewport, onTravel }: MiniMapProps) {
  // Toute la carte est déjà visible : la vignette ne ferait que la cacher.
  if (viewport.width >= 0.99 && viewport.height >= 0.99) return null;

  const travel = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onTravel((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
  };
  return (
    <svg
      className={styles.minimap}
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      shapeRendering="crispEdges"
      aria-hidden
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        travel(event);
      }}
      onPointerMove={(event) => {
        if (event.buttons > 0) travel(event);
      }}
    >
      <polyline
        className={styles.route}
        points={route.map(({ x, y }) => `${x * VIEW.width},${y * VIEW.height}`).join(' ')}
      />
      {islands.map((island) => {
        const side = island.size + 1;
        const isFaded = found !== null && !found.includes(island);
        return (
          <rect
            key={island.merchant.name}
            className={isFaded ? styles.faded : found ? styles.found : styles.island}
            x={Math.round(island.x * VIEW.width - side / 2)}
            y={Math.round(island.y * VIEW.height - side / 2)}
            width={side}
            height={side}
          />
        );
      })}
      <rect
        className={styles.viewport}
        x={viewport.x * VIEW.width + 0.5}
        y={viewport.y * VIEW.height + 0.5}
        width={Math.max(0, viewport.width * VIEW.width - 1)}
        height={Math.max(0, viewport.height * VIEW.height - 1)}
      />
    </svg>
  );
}
