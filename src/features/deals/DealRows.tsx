import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { CopyLocation } from '@/components/CopyLocation';
import { ItemIcon } from '@/components/ItemIcon';
import type { Bargain, Resale } from '@/domain/deals';
import type { Item, Offer } from '@/domain/types';
import { formatMoney, formatNumber, formatPercent } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './DealRows.module.css';

export function BargainRow({
  bargain: { item, offer, fairPrice, discount },
}: {
  bargain: Bargain;
}) {
  return (
    <DealRow
      item={item}
      gain={`−${formatPercent(discount)}`}
      gainDetail={`au lieu de ${formatMoney(fairPrice)}`}
      places={<Place offer={offer} />}
    >
      {formatMoney(offer.unitPrice)} chez {offer.owner}, {formatNumber(offer.quantity)} en stock
    </DealRow>
  );
}

export function ResaleRow({ resale }: { resale: Resale }) {
  const { item, from, to, quantity, unitProfit, totalProfit } = resale;
  return (
    <DealRow
      item={item}
      gain={`+${formatMoney(totalProfit)}`}
      gainDetail={`${formatMoney(unitProfit)} × ${formatNumber(quantity)}`}
      places={
        <>
          <Place offer={from} />
          <Place offer={to} />
        </>
      }
    >
      Achète à {from.owner} pour {formatMoney(from.unitPrice)}, revends à {to.owner} pour{' '}
      {formatMoney(to.unitPrice)}
    </DealRow>
  );
}

interface DealRowProps {
  item: Item;
  gain: string;
  gainDetail: string;
  places: ReactNode;
  children: ReactNode;
}

function DealRow({ item, gain, gainDetail, places, children }: DealRowProps) {
  return (
    <li className={styles.row}>
      <ItemIcon material={item.material} />
      <div>
        <Link to={`/objets/${item.id}`} className={styles.name}>
          {item.name}
        </Link>
        <p className={ui.muted}>{children}</p>
      </div>
      <div className={styles.gain}>
        <strong className={`${ui.good} ${ui.number}`}>{gain}</strong>
        <p className={ui.muted}>{gainDetail}</p>
      </div>
      <div className={styles.places}>{places}</div>
    </li>
  );
}

function Place({ offer }: { offer: Offer }) {
  return offer.location ? (
    <CopyLocation location={offer.location} />
  ) : (
    <span className={ui.muted}>Hôtel des ventes</span>
  );
}
