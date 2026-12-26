import { useState } from 'react';
import { Link } from 'react-router';
import { CopyLocation } from '@/components/CopyLocation';
import type { Stop } from '@/domain/shoppingPlan';
import { formatMoney, formatNumber } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './TourPanel.module.css';

interface TourPanelProps {
  stops: readonly Stop[];
  onSelect: (name: string) => void;
}

/** La liste de courses, dans l'ordre du trajet, à cocher au fil des achats. */
export function TourPanel({ stops, onSelect }: TourPanelProps) {
  const [done, setDone] = useState<ReadonlySet<string>>(new Set());
  const left = stops
    .filter(({ owner }) => !done.has(owner))
    .reduce((sum, { cost }) => sum + cost, 0);

  const toggle = (owner: string) => {
    const next = new Set(done);
    if (!next.delete(owner)) next.add(owner);
    setDone(next);
  };

  return (
    <aside className={styles.panel} aria-label="Ma tournée">
      <h2>Ma tournée</h2>
      {stops.length === 0 ? (
        <>
          <p className={ui.muted}>
            Ajoute des objets à ta liste de courses : la carte trouvera les shops les moins chers et
            le trajet le plus court.
          </p>
          <Link to="/objets" className={ui.button}>
            Choisir des objets
          </Link>
        </>
      ) : (
        <>
          <ol className={styles.stops}>
            {stops.map(({ owner, purchases, cost }) => {
              const location = purchases[0]?.offer.location;
              return (
                <li key={owner} className={done.has(owner) ? styles.done : undefined}>
                  <label className={styles.stop}>
                    <input
                      type="checkbox"
                      checked={done.has(owner)}
                      onChange={() => {
                        toggle(owner);
                      }}
                    />
                    <span>
                      <strong>{owner}</strong>
                      {purchases.map(({ offer, item, quantity }) => (
                        <span key={offer.id} className={ui.muted}>
                          {formatNumber(quantity)} × {item.name}
                        </span>
                      ))}
                    </span>
                    <span className={ui.number}>{formatMoney(cost)}</span>
                  </label>
                  <div className={ui.actions}>
                    {location && <CopyLocation location={location} />}
                    <button
                      type="button"
                      className={styles.show}
                      onClick={() => {
                        onSelect(owner);
                      }}
                    >
                      Voir l'île
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
          <p role="status">
            {left > 0 ? `Reste à payer : ${formatMoney(left)}` : 'Tournée terminée !'}
          </p>
          <Link to="/liste">Modifier ma liste</Link>
        </>
      )}
    </aside>
  );
}
