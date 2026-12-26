import { CopyLocation } from '@/components/CopyLocation';
import type { Offer } from '@/domain/types';
import { formatMoney, formatNumber, formatTime } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './OfferList.module.css';

interface OfferListProps {
  title: string;
  offers: readonly Offer[];
  /** « en stock », « encore acceptés »… affiché après la quantité. */
  quantityLabel: string;
}

export function OfferList({ title, offers, quantityLabel }: OfferListProps) {
  if (offers.length === 0) return null;
  return (
    <section className={ui.section}>
      <h2>{title}</h2>
      <ul className={ui.rows}>
        {offers.map((offer) => (
          <li key={offer.id} className={styles.offer}>
            <strong className={`${styles.price} ${ui.number}`}>
              {formatMoney(offer.unitPrice)}
            </strong>
            <div>
              <p className={styles.owner}>{offer.owner}</p>
              <p className={ui.muted}>
                {formatNumber(offer.quantity)} {quantityLabel}
              </p>
            </div>
            <div className={styles.place}>
              {offer.location && <CopyLocation location={offer.location} />}
              {offer.expiresAt && (
                <span className={ui.muted}>Expire à {formatTime(offer.expiresAt)}</span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
