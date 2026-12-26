import styles from './DataTable.module.css';

interface DataTableProps {
  headings: readonly string[];
  rows: readonly (readonly string[])[];
}

/** Les valeurs d'un graphique en toutes lettres, repliées par défaut. */
export function DataTable({ headings, rows }: DataTableProps) {
  return (
    <details className={styles.details}>
      <summary>Voir les valeurs</summary>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              {headings.map((heading) => (
                <th key={heading} scope="col">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, index) => (
                  <td key={headings[index]}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
