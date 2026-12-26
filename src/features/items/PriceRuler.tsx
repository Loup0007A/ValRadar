import type { Item } from '@/domain/types';
import { formatMoney } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './PriceRuler.module.css';

/** Place chaque offre sur une échelle de prix logarithmique, avec le prix conseillé pour repère. */
export function PriceRuler({ item }: { item: Item }) {
  const selling = [...item.sellers, ...item.auctions];
  const fairPrice = item.estimate?.price;
  const prices = [...selling, ...item.buyers].map((offer) => offer.unitPrice);
  if (fairPrice !== undefined) prices.push(fairPrice);

  const lowest = Math.min(...prices);
  const highest = Math.max(...prices);
  // Sans deux prix différents et positifs, il n'y a pas d'échelle à montrer.
  if (prices.length < 2 || lowest <= 0 || lowest === highest) return null;

  const position = (price: number) => (Math.log(price / lowest) / Math.log(highest / lowest)) * 100;

  return (
    <figure className={styles.ruler}>
      <div className={styles.track} aria-hidden>
        <div className={styles.axis} />
        {selling.map((offer) => (
          <span
            key={offer.id}
            className={styles.offer}
            style={{ left: `${position(offer.unitPrice)}%` }}
          />
        ))}
        {item.buyers.map((offer) => (
          <span
            key={offer.id}
            className={`${styles.offer} ${styles.buyer}`}
            style={{ left: `${position(offer.unitPrice)}%` }}
          />
        ))}
        {fairPrice !== undefined && (
          <>
            <span className={styles.fair} style={{ left: `${position(fairPrice)}%` }} />
            <span
              className={styles.fairLabel}
              style={{
                left: `${position(fairPrice)}%`,
                // Le libellé glisse de gauche à droite pour rester dans le cadre.
                transform: `translateX(-${position(fairPrice)}%)`,
              }}
            >
              Prix conseillé
            </span>
          </>
        )}
      </div>
      <div className={`${styles.bounds} ${ui.muted} ${ui.number}`} aria-hidden>
        <span>{formatMoney(lowest)}</span>
        <span>{formatMoney(highest)}</span>
      </div>
      <figcaption className={`${styles.legend} ${ui.muted}`}>
        <span className={styles.keySeller}>Offre de vente</span>
        {item.buyers.length > 0 && <span className={styles.keyBuyer}>Shop acheteur</span>}
      </figcaption>
    </figure>
  );
}
