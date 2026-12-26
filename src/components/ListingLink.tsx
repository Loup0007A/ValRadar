import type { Listing } from '@/domain/merchants';
import { formatChange, formatMoney, formatNumber } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import { ItemLink } from './ItemLink';

/** Une offre vue depuis son propriétaire, comparée au prix conseillé quand il est sûr. */
export function ListingLink({ listing: { item, offer } }: { listing: Listing }) {
  const { estimate } = item;
  const gap =
    estimate && estimate.confidence !== 'low' ? offer.unitPrice / estimate.price - 1 : null;
  return (
    <ItemLink item={item} detail={describe(offer)}>
      <p className={ui.price}>{formatMoney(offer.unitPrice)}</p>
      {gap !== null && Math.abs(gap) >= 0.02 && <p className={ui.muted}>{formatChange(gap)}</p>}
    </ItemLink>
  );
}

function describe({ side, quantity }: Listing['offer']): string {
  if (side === 'buy') {
    return quantity > 0 ? `Achète, encore ${formatNumber(quantity)}` : 'Achète, shop plein';
  }
  return quantity > 0 ? `Vend, ${formatNumber(quantity)} en stock` : 'Vend, shop vide';
}
