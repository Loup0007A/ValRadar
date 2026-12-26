import { CopyLocation } from '@/components/CopyLocation';
import { PlayerLink } from '@/components/PlayerLink';
import type { Offer } from '@/domain/types';
import { formatMoney, formatNumber, formatTime, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './OfferList.module.css';

const VISIBLE_COUNT = 10;

interface OfferListProps {
  title: string;
  offers: readonly Offer[];
  /** « en stock », « encore acceptés »… affiché après la quantité. */
  quantityLabel: string;
}

export function OfferList({ title, offers, quantityLabel }: OfferListProps) {
  if (offers.length === 0) return null;
  const hidden = offers.slice(VISIBLE_COUNT);
  const row = (offer: Offer) => (
    <OfferRow key={offer.id} offer={offer} quantityLabel={quantityLabel} />
  );
  return (
    <section className={ui.section}>
      <h2>{title}</h2>
      <ul className={ui.rows}>{offers.slice(0, VISIBLE_COUNT).map(row)}</ul>
      {hidden.length > 0 && (
        <details>
          <summary>Voir {plural(hidden.length, 'autre offre', 'autres offres')}</summary>
          <ul className={ui.rows}>{hidden.map(row)}</ul>
        </details>
      )}
    </section>
  );
}

function OfferRow({ offer, quantityLabel }: { offer: Offer; quantityLabel: string }) {
  return (
    <li className={styles.offer}>
      <strong className={ui.price}>{formatMoney(offer.unitPrice)}</strong>
      <div>
        <PlayerLink name={offer.owner} />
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
  );
}
