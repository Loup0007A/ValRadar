import { useMemo } from 'react';
import { Link } from 'react-router';
import { MarketView } from '@/components/MarketView';
import type { Catalog } from '@/domain/catalog';
import type { Build } from '@/domain/workshop';
import { shoppingList, useShoppingList } from '@/features/list/shoppingListStore';
import { formatMoney, formatNumber, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import { BlockSwatch } from './BlockSwatch';
import { quoteBuild } from './quote';
import styles from './Quote.module.css';

/** Le prix de l'île si on la construisait pour de vrai, à envoyer dans la liste de courses. */
export function Quote({ build }: { build: Build }) {
  if (build.size === 0) return null;
  return (
    <div className={`${ui.panel} ${ui.section} ${styles.quote}`}>
      <MarketView>{(catalog) => <Estimate build={build} catalog={catalog} />}</MarketView>
    </div>
  );
}

function Estimate({ build, catalog }: { build: Build; catalog: Catalog }) {
  const { lines, total } = useMemo(() => quoteBuild(build, catalog), [build, catalog]);
  const list = useShoppingList();
  const unsold = lines.filter(({ item }) => item === null).length;
  const sold = lines.flatMap(({ item, count }) => (item ? [{ item, count }] : []));
  const isListed =
    sold.length > 0 &&
    sold.every(({ item, count }) =>
      list.some(({ itemId, quantity }) => itemId === item.id && quantity >= count),
    );

  return (
    <>
      <div className={ui.titleRow}>
        <div>
          <h2>Et en vrai ?</h2>
          <p className={ui.muted}>
            Le prix de ton île avec les shops ouverts en ce moment
            {unsold > 0 && `, sans ${plural(unsold, 'sorte')} de blocs que personne ne vend`}.
          </p>
        </div>
        <p className={ui.price}>{formatMoney(Math.round(total))}</p>
      </div>
      <ul className={styles.lines}>
        {lines.map(({ letter, name, count, item, available, cost }) => (
          <li key={letter}>
            <BlockSwatch letter={letter} />
            <span>
              {formatNumber(count)} ×{' '}
              {item ? <Link to={`/objets/${item.id}`}>{item.name}</Link> : name}
            </span>
            <span className={ui.muted}>
              {item
                ? available < count
                  ? `${formatNumber(available)} en stock, ${formatMoney(Math.round(cost))}`
                  : formatMoney(Math.round(cost))
                : 'pas en vente'}
            </span>
          </li>
        ))}
      </ul>
      <div className={ui.actions}>
        <button
          type="button"
          className={ui.button}
          disabled={sold.length === 0 || isListed}
          onClick={() => {
            for (const { item, count } of sold) shoppingList.add(item.id, item.name, count);
          }}
        >
          Tout ajouter à ma liste
        </button>
        {isListed && (
          <p role="status">
            C'est dans <Link to="/liste">ta liste de courses</Link>.
          </p>
        )}
      </div>
    </>
  );
}
