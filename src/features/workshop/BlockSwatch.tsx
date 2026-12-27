import { styleOf } from './palette';
import styles from './BlockSwatch.module.css';

/** Pastille d'un bloc : son dessus, puis son côté. */
export function BlockSwatch({ letter }: { letter: string }) {
  const { top, side } = styleOf(letter);
  return (
    <span
      className={styles.swatch}
      style={{
        background: `linear-gradient(rgb(${top.join(' ')}) 45%, rgb(${side.join(' ')}) 45%)`,
      }}
    />
  );
}
