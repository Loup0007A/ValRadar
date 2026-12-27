import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import {
  isInside,
  rotate,
  SIDE,
  strokeCells,
  toIndex,
  type Brush,
  type Build,
  type Cell,
} from '@/domain/workshop';
import {
  drawFloor,
  renderBuild,
  SCENE,
  targetAt,
  type Ghost,
  type Target,
  type View,
} from './scene';
import styles from './Stage.module.css';

export const ERASER = 'gomme';
export const PICKER = 'pipette';
const FINE_BRUSH: Brush = { mirrored: false, wide: false };

interface StageProps {
  build: Build;
  view: View;
  brush?: Brush;
  /** Lettre du bloc choisi, la gomme ou la pipette. Null pour une île qu'on ne peut que regarder. */
  tool: string | null;
  onEdit?: (cells: Cell[], letter: string | null) => void;
  /** Bloc relevé par la pipette, ou par un clic avec Alt. */
  onPick?: (letter: string) => void;
}

const MOVES: Record<string, Cell> = {
  ArrowUp: { x: 0, y: -1, z: 0 },
  ArrowDown: { x: 0, y: 1, z: 0 },
  ArrowLeft: { x: -1, y: 0, z: 0 },
  ArrowRight: { x: 1, y: 0, z: 0 },
  PageUp: { x: 0, y: 0, z: 1 },
  PageDown: { x: 0, y: 0, z: -1 },
};

export function Stage(props: StageProps) {
  const { build, view, brush = FINE_BRUSH, tool, onEdit, onPick } = props;
  const { quarters } = view;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [cursor, setCursor] = useState<Cell | null>(null);
  const isErasing = tool === ERASER;

  // Le bloc fantôme ne doit pas gêner la visée : on vise dans un rendu qui ne le contient pas.
  const base = useMemo(() => renderBuild(build, view), [build, view]);

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const ghosts =
      cursor && tool && tool !== PICKER
        ? strokeCells(cursor, brush).map((cell): Ghost => ({
            cell,
            kind: isErasing ? 'erase' : 'place',
            letter: tool,
          }))
        : [];
    const { image } = ghosts.length > 0 ? renderBuild(build, view, ghosts) : base;
    context.putImageData(image, 0, 0);
    if (tool) drawFloor(context);
  }, [base, build, view, cursor, tool, brush, isErasing]);

  const targetOf = (event: MouseEvent<HTMLCanvasElement>): Target => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * SCENE.width;
    const y = ((event.clientY - box.top) / box.height) * SCENE.height;
    return targetAt(base, x, y, quarters);
  };
  const aim = (event: MouseEvent<HTMLCanvasElement>): Cell | null => {
    const { hit, next } = targetOf(event);
    const cell = isErasing ? hit : next;
    return cell && isInside(cell) ? cell : null;
  };
  const pick = (cell: Cell | null) => {
    const letter = cell && build.get(toIndex(cell));
    if (letter) onPick?.(letter);
  };
  const apply = (cell: Cell | null) => {
    if (tool === PICKER) pick(cell);
    else if (cell && tool) onEdit?.(strokeCells(cell, brush), isErasing ? null : tool);
  };
  const erase = (cell: Cell) => {
    onEdit?.(strokeCells(cell, brush), null);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const from = cursor ?? { x: SIDE / 2, y: SIDE / 2, z: 4 };
    const move = MOVES[event.key];
    if (move) {
      // Les flèches suivent l'écran, quel que soit le sens de l'île.
      const seen = rotate(from, quarters);
      const next = rotate(
        { x: seen.x + move.x, y: seen.y + move.y, z: seen.z + move.z },
        -quarters,
      );
      if (isInside(next)) setCursor(next);
    } else if (event.key === 'Enter' || event.key === ' ') apply(from);
    else if (event.key === 'Delete' || event.key === 'Backspace') erase(from);
    else return;
    event.preventDefault();
  };

  return (
    <canvas
      ref={canvas}
      className={`${styles.stage} ${tool ? styles.editable : ''}`}
      data-night={view.night}
      width={SCENE.width}
      height={SCENE.height}
      role="img"
      aria-label={
        tool
          ? 'Ton île. Flèches, Page haut et Page bas pour déplacer le curseur, Entrée pour poser, Suppr pour retirer.'
          : 'Île partagée'
      }
      tabIndex={tool ? 0 : undefined}
      onPointerMove={(event) => {
        if (tool && event.pointerType === 'mouse') setCursor(aim(event));
      }}
      onPointerLeave={() => {
        setCursor(null);
      }}
      onClick={(event) => {
        if (event.altKey || tool === PICKER) pick(targetOf(event).hit);
        else apply(aim(event));
        setCursor(null);
      }}
      onContextMenu={(event) => {
        if (!tool) return;
        event.preventDefault();
        const { hit } = targetOf(event);
        if (hit && build.has(toIndex(hit))) erase(hit);
      }}
      onKeyDown={tool ? onKeyDown : undefined}
    />
  );
}
