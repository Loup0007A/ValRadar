import type { ReactNode } from 'react';
import ui from '@/styles/ui.module.css';
import styles from './BarList.module.css';

export interface Bar {
  key: string;
  label: ReactNode;
  value: number;
  text: string;
  /** Couleur propre à ce que la barre représente ; sinon celle de la page. */
  color?: string;
}

/** Barres horizontales, chacune avec son nom et sa valeur écrits au-dessus. */
export function BarList({ bars }: { bars: readonly Bar[] }) {
  const max = Math.max(...bars.map(({ value }) => value), 0) || 1;
  return (
    <ul className={styles.list}>
      {bars.map(({ key, label, value, text, color }) => (
        <li key={key} className={styles.row}>
          <div className={styles.label}>
            <span>{label}</span>
            <strong className={ui.number}>{text}</strong>
          </div>
          <span
            className={styles.bar}
            style={{ width: `${(value / max) * 100}%`, background: color }}
            aria-hidden
          />
        </li>
      ))}
    </ul>
  );
}
