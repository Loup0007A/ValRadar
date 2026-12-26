import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { isInside, rotate, SIDE, toIndex, type Build, type Cell } from '@/domain/workshop';
import { drawFloor, renderBuild, SCENE, targetAt, type Ghost } from './scene';
import styles from './Stage.module.css';

export const ERASER = 'gomme';

interface StageProps {
  build: Build;
  quarters: number;
  /** Lettre du bloc choisi, ou la gomme. Null pour une île qu'on ne peut que regarder. */
  tool: string | null;
  onEdit: (cell: Cell, letter: string | null) => void;
}

const MOVES: Record<string, Cell> = {
  ArrowUp: { x: 0, y: -1, z: 0 },
  ArrowDown: { x: 0, y: 1, z: 0 },
  ArrowLeft: { x: -1, y: 0, z: 0 },
  ArrowRight: { x: 1, y: 0, z: 0 },
  PageUp: { x: 0, y: 0, z: 1 },
  PageDown: { x: 0, y: 0, z: -1 },
};

export function Stage({ build, quarters, tool, onEdit }: StageProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [cursor, setCursor] = useState<Cell | null>(null);
  const isErasing = tool === ERASER;

  // Le bloc fantôme ne doit pas gêner la visée : on vise dans un rendu qui ne le contient pas.
  const base = useMemo(() => renderBuild(build, quarters, null), [build, quarters]);

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    const ghost: Ghost | null =
      cursor && tool && isInside(cursor)
        ? { cell: cursor, kind: isErasing ? 'erase' : 'place', letter: tool }
        : null;
    context.putImageData((ghost ? renderBuild(build, quarters, ghost) : base).image, 0, 0);
    if (tool) drawFloor(context);
  }, [base, build, quarters, cursor, tool, isErasing]);

  const aim = (event: MouseEvent<HTMLCanvasElement>): Cell | null => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * SCENE.width;
    const y = ((event.clientY - box.top) / box.height) * SCENE.height;
    const { hit, next } = targetAt(base, x, y, quarters);
    const cell = isErasing ? hit : next;
    return cell && isInside(cell) ? cell : null;
  };
  const apply = (cell: Cell | null) => {
    if (cell && tool) onEdit(cell, isErasing ? null : tool);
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
    else if (event.key === 'Delete' || event.key === 'Backspace') onEdit(from, null);
    else return;
    event.preventDefault();
  };

  return (
    <canvas
      ref={canvas}
      className={`${styles.stage} ${tool ? styles.editable : ''}`}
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
        const cell = aim(event);
        apply(cell);
        setCursor(null);
      }}
      onContextMenu={(event) => {
        if (!tool) return;
        event.preventDefault();
        const box = event.currentTarget.getBoundingClientRect();
        const { hit } = targetAt(
          base,
          ((event.clientX - box.left) / box.width) * SCENE.width,
          ((event.clientY - box.top) / box.height) * SCENE.height,
          quarters,
        );
        if (hit && build.has(toIndex(hit))) onEdit(hit, null);
      }}
      onKeyDown={tool ? onKeyDown : undefined}
    />
  );
}
