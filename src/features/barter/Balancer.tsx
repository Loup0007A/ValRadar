import { ItemSprite } from '@/components/pixel/ItemIcon';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { findMakeweights, type Load } from '@/domain/barter';
import type { Catalog } from '@/domain/catalog';
import { formatMoney, formatNumber } from '@/lib/format';
import ui from '@/styles/ui.module.css';

interface BalancerProps {
  title: string;
  gap: number;
  catalog: Catalog;
  excluded: readonly string[];
  onMoney: (money: number) => void;
  onLoad: (load: Load) => void;
}

const MAKEWEIGHT_COUNT = 5;

/** Des appoints tout prêts : de l'argent, ou des objets courants de la même valeur. */
export function Balancer({ title, gap, catalog, excluded, onMoney, onLoad }: BalancerProps) {
  const money = Math.round(gap);
  const makeweights = findMakeweights(gap, catalog, new Set(excluded), MAKEWEIGHT_COUNT);
  return (
    <section className={ui.section}>
      <h2>{title}</h2>
      <div className={ui.actions}>
        {money > 0 && (
          <button
            type="button"
            className={ui.buttonQuiet}
            onClick={() => {
              onMoney(money);
            }}
          >
            <PixelIcon name="bag" color="#e8b53d" />
            {formatMoney(money)}
          </button>
        )}
        {makeweights.map(({ item, quantity }) => (
          <button
            key={item.id}
            type="button"
            className={ui.buttonQuiet}
            onClick={() => {
              onLoad({ itemId: item.id, quantity });
            }}
          >
            <ItemSprite material={item.material} size={24} />
            {formatNumber(quantity)} × {item.name}
          </button>
        ))}
      </div>
    </section>
  );
}
