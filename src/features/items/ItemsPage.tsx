import { useDeferredValue } from 'react';
import { useSearchParams } from 'react-router';
import { ItemLink } from '@/components/ItemLink';
import { ItemPrice } from '@/components/ItemPrice';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { categoryColor } from '@/components/pixel/categoryColors';
import { searchItems, type Catalog } from '@/domain/catalog';
import { CATEGORIES, categoryOf } from '@/domain/category';
import type { Item } from '@/domain/types';
import { plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { describeOffers } from './describeOffers';
import styles from './ItemsPage.module.css';

const SORTS = {
  demande: { label: 'Les plus vendus', compare: byDescending((item) => item.history?.volume) },
  nom: { label: 'De A à Z', compare: () => 0 },
  cher: { label: 'Les plus chers', compare: byDescending((item) => item.estimate?.price) },
  abordable: {
    label: 'Les moins chers',
    compare: byDescending((item) => item.estimate && -item.estimate.price),
  },
};
type Sort = keyof typeof SORTS;
const isSort = (value: string | null): value is Sort => value !== null && value in SORTS;

/** Les objets sans valeur vont à la fin ; à égalité, l'ordre alphabétique du catalogue reste. */
function byDescending(value: (item: Item) => number | null | undefined) {
  return (a: Item, b: Item) => {
    const [x, y] = [value(a) ?? -Infinity, value(b) ?? -Infinity];
    return x === y ? 0 : y - x;
  };
}

/** Recherche, catégorie et tri vivent dans l'adresse : retour arrière et partage les conservent. */
export function ItemsPage() {
  usePageTitle('Objets');
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const category = params.get('categorie') ?? '';
  const sortParam = params.get('tri');
  const sort = isSort(sortParam) ? sortParam : 'demande';

  const setParam = (key: string, value: string) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  };

  return (
    <div className={ui.page}>
      <h1>Objets</h1>
      <section className={ui.section} aria-label="Recherche">
        <div className={styles.filters}>
          <input
            type="search"
            className={ui.input}
            aria-label="Chercher un objet"
            placeholder="Potion de fly, bûche, spawner…"
            autoComplete="off"
            value={query}
            onChange={(event) => {
              setParam('q', event.target.value);
            }}
          />
          <select
            className={ui.input}
            aria-label="Trier"
            value={sort}
            onChange={(event) => {
              setParam('tri', event.target.value);
            }}
          >
            {Object.entries(SORTS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.categories} role="group" aria-label="Catégories">
          {(['', ...CATEGORIES] as const).map((name) => (
            <button
              key={name}
              type="button"
              className={styles.category}
              aria-pressed={category === name}
              onClick={() => {
                setParam('categorie', name);
              }}
            >
              {name !== '' && (
                <span className={styles.swatch} style={{ background: categoryColor(name) }} />
              )}
              {name || 'Tout'}
            </button>
          ))}
        </div>
        <MarketView>
          {(catalog) => <Results catalog={catalog} query={query} category={category} sort={sort} />}
        </MarketView>
      </section>
    </div>
  );
}

interface ResultsProps {
  catalog: Catalog;
  query: string;
  category: string;
  sort: Sort;
}

function Results({ catalog, query, category, sort }: ResultsProps) {
  const deferredQuery = useDeferredValue(query);
  const items = searchItems(catalog.items, deferredQuery)
    .filter(({ material }) => !category || categoryOf(material) === category)
    .sort(SORTS[sort].compare);

  if (items.length === 0) {
    return (
      <Notice role="status">
        Aucun objet trouvé. Essaie un nom plus court ou choisis la catégorie « Tout ».
      </Notice>
    );
  }
  return (
    <>
      <p className={ui.muted} role="status">
        {plural(items.length, 'objet')}, prix conseillé à l'unité
      </p>
      <ul className={ui.tiles}>
        {items.map((item) => (
          <li key={item.id}>
            <ItemLink item={item} detail={describeOffers(item)}>
              <ItemPrice item={item} />
            </ItemLink>
          </li>
        ))}
      </ul>
    </>
  );
}
