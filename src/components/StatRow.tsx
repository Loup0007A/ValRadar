import ui from '@/styles/ui.module.css';
import styles from './StatRow.module.css';

export interface Stat {
  label: string;
  value: string;
  detail: string;
}

export function StatRow({ stats }: { stats: readonly Stat[] }) {
  return (
    <dl className={`${ui.panel} ${styles.stats}`}>
      {stats.map(({ label, value, detail }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <span className={styles.value}>{value}</span>
            <span className={ui.muted}>{detail}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
