import type { ReactNode } from 'react';
import { ItemLink } from '@/components/ItemLink';
import type { Item } from '@/domain/types';
import type { Advice } from '@/domain/weather';
import { formatChange, formatCompactMoney, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './AdviceList.module.css';

/** Trois gestes concrets tirés du bulletin. */
export function AdviceList({ advice: { sell, buy, wait } }: { advice: Advice }) {
  if (!sell && !buy && !wait) return null;
  return (
    <section className={ui.section}>
      <h2>Que faire aujourd'hui</h2>
      <ul className={styles.advice}>
        {sell && (
          <Tip
            verb="Vends"
            tone={ui.good}
            item={sell.item}
            price={sell.item.history.median}
            detail={
              sell.daysLeft < 1
                ? 'Shops vides ou presque, et toujours demandé'
                : `Shops vides dans ${plural(Math.round(sell.daysLeft), 'jour')}`
            }
          />
        )}
        {buy && (
          <Tip
            verb="Achète"
            tone={ui.good}
            item={buy.item}
            price={buy.item.sellers[0]?.unitPrice ?? buy.price}
            detail={`${formatChange(buy.change)} en 24 h`}
          />
        )}
        {wait && (
          <Tip
            verb="Attends"
            tone={ui.bad}
            item={wait.item}
            price={wait.price}
            detail={`${formatChange(wait.change)} en 24 h`}
          />
        )}
      </ul>
    </section>
  );
}

interface TipProps {
  verb: string;
  tone: string | undefined;
  item: Item;
  price: number;
  detail: ReactNode;
}

function Tip({ verb, tone, item, price, detail }: TipProps) {
  return (
    <li>
      <h3 className={tone}>{verb}</h3>
      <ItemLink item={item} detail={detail}>
        <p className={ui.price}>{formatCompactMoney(price)}</p>
      </ItemLink>
    </li>
  );
}
