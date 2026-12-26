import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import ui from '@/styles/ui.module.css';
import { DataTable } from './DataTable';
import styles from './LineChart.module.css';
import { niceTicks } from './scale';

export interface ChartPoint {
  x: number;
  y: number;
  /** Nom court, sous l'axe et dans le tableau. */
  label: string;
  detail?: string;
}

interface LineChartProps {
  title: string;
  points: readonly ChartPoint[];
  formatY: (value: number) => string;
  /** Bornes fixes de l'axe vertical ; sinon elles suivent les données. */
  range?: [number, number];
  xHeading: string;
  yHeading: string;
}

const HEIGHT = 230;
const MARGIN = { top: 14, right: 18, bottom: 28 };
const LABEL_GAP = 68;

export function LineChart({ title, points, formatY, range, xHeading, yHeading }: LineChartProps) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState<number | null>(null);
  const ys = points.map((point) => point.y);
  const ticks = niceTicks(range?.[0] ?? Math.min(...ys), range?.[1] ?? Math.max(...ys));
  const [low, high] = [ticks[0] ?? 0, ticks.at(-1) ?? 1];
  const [start, end] = [points[0]?.x ?? 0, points.at(-1)?.x ?? 1];

  const left = Math.max(...ticks.map((tick) => formatY(tick).length)) * 7.5 + 12;
  const bottom = HEIGHT - MARGIN.bottom;
  const toX = (x: number) =>
    left + ((x - start) / (end - start || 1)) * (width - left - MARGIN.right);
  const toY = (y: number) => bottom - ((y - low) / (high - low)) * (bottom - MARGIN.top);
  const line = points.map(({ x, y }, i) => `${i ? 'L' : 'M'}${toX(x)} ${toY(y)}`).join('');
  const current = active === null ? undefined : points[active];

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const distances = points.map((point) => Math.abs(toX(point.x) - x));
    setActive(distances.indexOf(Math.min(...distances)));
  };
  const step = (event: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (move === undefined) return;
    event.preventDefault();
    setActive((index) =>
      Math.min(points.length - 1, Math.max(0, (index ?? (move > 0 ? -1 : points.length)) + move)),
    );
  };
  const clear = () => {
    setActive(null);
  };

  return (
    <figure className={styles.figure}>
      <div className={styles.plot} ref={ref}>
        <svg
          height={HEIGHT}
          role="img"
          aria-label={`${title}. Flèches gauche et droite pour lire chaque valeur.`}
          tabIndex={0}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={clear}
          onKeyDown={step}
          onBlur={clear}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                className={styles.grid}
                x1={left}
                x2={width - MARGIN.right}
                y1={toY(tick)}
                y2={toY(tick)}
              />
              <text className={styles.axisText} x={left - 10} y={toY(tick) + 4} textAnchor="end">
                {formatY(tick)}
              </text>
            </g>
          ))}
          {visibleLabels(points, toX).map((point) => (
            <text
              key={point.x}
              className={styles.axisText}
              x={toX(point.x)}
              y={HEIGHT - 6}
              textAnchor={point.x === end ? 'end' : point.x === start ? 'start' : 'middle'}
            >
              {point.label}
            </text>
          ))}
          {/* Une surface ne se lit que depuis zéro. */}
          {low === 0 && (
            <path
              className={styles.area}
              d={`${line}L${toX(end)} ${bottom}L${toX(start)} ${bottom}Z`}
            />
          )}
          <path className={styles.line} d={line} />
          {current && (
            <line
              className={styles.crosshair}
              x1={toX(current.x)}
              x2={toX(current.x)}
              y1={MARGIN.top}
              y2={bottom}
            />
          )}
          {(points.length <= 12 ? points : points.slice(-1)).map((point) => (
            <circle
              key={point.x}
              className={styles.dot}
              cx={toX(point.x)}
              cy={toY(point.y)}
              r={5}
            />
          ))}
          {current && (
            <circle className={styles.dot} cx={toX(current.x)} cy={toY(current.y)} r={7} />
          )}
        </svg>
        {current && (
          <div
            className={styles.tooltip}
            role="status"
            style={
              toX(current.x) > width / 2
                ? { right: width - toX(current.x) + 12 }
                : { left: toX(current.x) + 12 }
            }
          >
            <strong>{formatY(current.y)}</strong>
            <span className={ui.muted}>{current.detail ?? current.label}</span>
          </div>
        )}
      </div>
      <DataTable
        headings={[xHeading, yHeading]}
        rows={points.map(({ y, label, detail }) => [detail ?? label, formatY(y)])}
      />
    </figure>
  );
}

/** Saute les dates qui se chevaucheraient, en gardant toujours la dernière. */
function visibleLabels(points: readonly ChartPoint[], toX: (x: number) => number): ChartPoint[] {
  const kept: ChartPoint[] = [];
  for (const point of points.toReversed()) {
    const next = kept.at(-1);
    if (!next || toX(next.x) - toX(point.x) >= LABEL_GAP) kept.push(point);
  }
  return kept;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    if (!ref.current) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(ref.current);
    return () => {
      observer.disconnect();
    };
  }, []);
  return [ref, width] as const;
}
