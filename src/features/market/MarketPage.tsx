import { Link } from 'react-router';
import { BarList } from '@/components/charts/BarList';
import { ItemLink } from '@/components/ItemLink';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { StatRow } from '@/components/StatRow';
import type { Catalog } from '@/domain/catalog';
import { CATEGORIES, categoryOf } from '@/domain/category';
import { findPriceMoves, topSelling, turnover, type PriceMove } from '@/domain/trade';
import type { Item } from '@/domain/types';
import { formatCompactMoney, formatMoney, formatNumber, formatPercent } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';

const TOP_COUNT = 8;

export function MarketPage() {
  usePageTitle('Marché');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Marché</h1>
        <p className={ui.lead}>
          Ce qui se vend dans les shops depuis 7 jours. Les objets qui partagent le même nom, comme
          les livres enchantés, ne sont pas comptés.
        </p>
      </header>
      <MarketView>{(catalog) => <Overview catalog={catalog} />}</MarketView>
    </div>
  );
}

function Overview({ catalog: { items } }: { catalog: Catalog }) {
  const traded = topSelling(items, items.length);
  const activeShops = sum(items, ({ sellers, buyers }) => sellers.length + buyers.length);
  const emptyShops = sum(items, (item) => item.emptyShops);
  return (
    <>
      <StatRow
        stats={[
          {
            label: 'Échangés en 7 jours',
            value: formatCompactMoney(traded.reduce((total, item) => total + turnover(item), 0)),
            detail: 'dans les shops, au prix médian',
          },
          {
            label: 'Shops actifs',
            value: formatNumber(activeShops),
            detail: 'avec du stock ou de la place',
          },
          {
            label: "Shops à l'arrêt",
            value: formatPercent(emptyShops / (activeShops + emptyShops || 1)),
            detail: `${formatNumber(emptyShops)} vides ou pleins`,
          },
        ]}
      />
      <div className={ui.columns}>
        <section className={ui.section}>
          <header>
            <h2>Ce qui rapporte le plus</h2>
            <p className={ui.muted}>Argent échangé par objet en 7 jours.</p>
          </header>
          <div className={ui.panel}>
            <BarList
              bars={traded.slice(0, TOP_COUNT).map((item) => ({
                key: item.id,
                label: <Link to={`/objets/${item.id}`}>{item.name}</Link>,
                value: turnover(item),
                text: formatCompactMoney(turnover(item)),
              }))}
            />
          </div>
        </section>
        <section className={ui.section}>
          <header>
            <h2>Où la concurrence est forte</h2>
            <p className={ui.muted}>Shops vendeurs en stock par catégorie.</p>
          </header>
          <div className={ui.panel}>
            <BarList bars={sellersByCategory(items)} />
          </div>
        </section>
      </div>
      <PriceMoves moves={findPriceMoves(items)} />
    </>
  );
}

function PriceMoves({ moves }: { moves: readonly PriceMove[] }) {
  return (
    <section className={ui.section}>
      <header>
        <h2>Prix qui bougent</h2>
        <p className={ui.muted}>Ventes des dernières 24 h comparées à la moyenne sur 7 jours.</p>
      </header>
      {moves.length > 0 ? (
        <ul className={ui.rows}>
          {moves.slice(0, TOP_COUNT).map(({ item, price, change }) => (
            <li key={item.id}>
              <ItemLink item={item} detail={`${formatMoney(price)} aujourd'hui`}>
                <span className={`${ui.price} ${change > 0 ? ui.bad : ui.good}`}>
                  {change > 0 ? '+' : '−'}
                  {formatPercent(Math.abs(change))}
                </span>
              </ItemLink>
            </li>
          ))}
        </ul>
      ) : (
        <Notice>Les prix sont stables depuis hier.</Notice>
      )}
    </section>
  );
}

function sellersByCategory(items: readonly Item[]) {
  return CATEGORIES.map((category) => {
    const count = sum(
      items.filter(({ material }) => categoryOf(material) === category),
      ({ sellers }) => sellers.length,
    );
    return { key: category, label: category, value: count, text: formatNumber(count) };
  }).sort((a, b) => b.value - a.value);
}

const sum = (items: readonly Item[], value: (item: Item) => number): number =>
  items.reduce((total, item) => total + value(item), 0);
