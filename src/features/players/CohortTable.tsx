import type { CSSProperties } from 'react';
import type { ActivityArchive } from '@/api/archive';
import { formatPercent, formatShortDate } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './CohortTable.module.css';

export function CohortTable({ activity }: { activity: ActivityArchive }) {
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col">Semaine du</th>
            <th scope="col">Arrivés</th>
            {activity.retention.map(({ day }) => (
              <th key={day} scope="col">
                {day} j
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {activity.cohorts.map(({ week, size, retained }) => (
            <tr key={week}>
              <th scope="row">{formatShortDate(week)}</th>
              <td>{size}</td>
              {retained.map((count, index) => (
                <Cell key={activity.retention[index]?.day} count={count} size={size} />
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Cell({ count, size }: { count: number | null; size: number }) {
  if (count === null) {
    return (
      <td>
        <span className={ui.srOnly}>Trop tôt</span>
      </td>
    );
  }
  const share = count / size;
  return (
    <td className={styles.share} style={{ '--share': share * 100 } as CSSProperties}>
      {formatPercent(share)}
    </td>
  );
}
