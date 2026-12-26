import { Link } from 'react-router';
import { CopyLocation } from '@/components/CopyLocation';
import { ListingLink } from '@/components/ListingLink';
import { PlayerHead, profilePath } from '@/components/PlayerLink';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import type { Listing, Merchant } from '@/domain/merchants';
import { formatCompactMoney, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './IslandCard.module.css';

interface IslandCardProps {
  merchant: Merchant;
  /** Offres à montrer en premier, d'après les filtres de la carte. */
  isFeatured: (listing: Listing) => boolean;
  onClose: () => void;
}

export function IslandCard({ merchant, isFeatured, onClose }: IslandCardProps) {
  const { name, shops, stockValue } = merchant;
  const listings = shops.toSorted((a, b) => Number(isFeatured(b)) - Number(isFeatured(a)));
  const location = listings[0]?.offer.location;
  return (
    <aside className={styles.card} aria-label={`Île de ${name}`}>
      <header className={styles.header}>
        <PlayerHead key={name} name={name} size={40} />
        <div>
          <h2>{name}</h2>
          <p className={ui.muted}>
            {plural(shops.length, 'shop ouvert', 'shops ouverts')}
            {stockValue > 0 && `, ${formatCompactMoney(stockValue)} de stock`}
          </p>
        </div>
        <button type="button" className={styles.close} aria-label="Fermer" onClick={onClose}>
          <PixelIcon name="cross" />
        </button>
      </header>
      <ul className={styles.shops}>
        {listings.map((listing) => (
          <li key={listing.offer.id}>
            <ListingLink listing={listing} />
          </li>
        ))}
      </ul>
      <div className={ui.actions}>
        <Link to={profilePath(name)} className={ui.button}>
          Voir le profil
        </Link>
        {location && <CopyLocation location={location} />}
      </div>
    </aside>
  );
}
