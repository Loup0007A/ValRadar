import { ItemLink } from '@/components/ItemLink';
import type { Bargain, Resale } from '@/domain/deals';
import type { Shortage } from '@/domain/trade';
import { formatMoney, formatNumber, formatPercent, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';

export function BargainLink({ bargain }: { bargain: Bargain }) {
  const { item, offer, fairPrice, discount } = bargain;
  return (
    <ItemLink
      item={item}
      detail={`${formatNumber(offer.quantity)} chez ${offer.owner}${offer.source === 'auction' ? " à l'HDV" : ''}`}
    >
      <p className={ui.price}>{formatMoney(offer.unitPrice)}</p>
      <p className={ui.muted}>
        <span className={ui.good}>−{formatPercent(discount)}</span> sur {formatMoney(fairPrice)}
      </p>
    </ItemLink>
  );
}

export function ShortageLink({ shortage: { item, daysLeft } }: { shortage: Shortage }) {
  return (
    <ItemLink
      item={item}
      detail={
        daysLeft === 0
          ? 'En rupture partout'
          : `Stock pour ${daysLeft < 1 ? "moins d'un jour" : plural(Math.round(daysLeft), 'jour')}`
      }
    >
      <p className={ui.price}>{formatMoney(item.history.median)}</p>
      <p className={ui.muted}>{formatNumber(item.history.volume)} vendus en 7 jours</p>
    </ItemLink>
  );
}

export function ResaleLink({ resale }: { resale: Resale }) {
  const { item, from, to, quantity, unitProfit, totalProfit } = resale;
  return (
    <ItemLink
      item={item}
      detail={`${from.owner} vend à ${formatMoney(from.unitPrice)}, ${to.owner} achète à ${formatMoney(to.unitPrice)}`}
    >
      <p className={`${ui.price} ${ui.good}`}>+{formatMoney(totalProfit)}</p>
      <p className={ui.muted}>
        {formatMoney(unitProfit)} × {formatNumber(quantity)}
      </p>
    </ItemLink>
  );
}
