import type { Location } from '@/domain/types';
import { CopyButton } from './CopyButton';
import styles from './CopyLocation.module.css';

export function CopyLocation({ location: { x, y, z } }: { location: Location }) {
  const text = `${x} ${y} ${z}`;
  return (
    <CopyButton text={text} label="Copier les coordonnées" className={styles.button}>
      {text}
    </CopyButton>
  );
}
