import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { layoutArchipelago, type Island } from '@/domain/archipelago';
import { searchItems, type Catalog } from '@/domain/catalog';
import { CATEGORIES, categoryOf } from '@/domain/category';
import { findBargains } from '@/domain/deals';
import { orderStops } from '@/domain/route';
import { planShopping, type Stop } from '@/domain/shoppingPlan';
import { useShoppingList } from '@/features/list/shoppingListStore';
import { formatPercent, plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { IslandCard } from './IslandCard';
import { CATEGORY_COLORS } from './islandSprite';
import styles from './MapPage.module.css';
import { TourPanel } from './TourPanel';
import { World } from './World';

const VIEWS = {
  tout: 'Tous les shops',
  affaires: 'Bonnes affaires',
  rachats: 'Qui achète ?',
  tournee: 'Ma tournée',
} as const;
type View = keyof typeof VIEWS;
const isView = (value: string | null): value is View => value !== null && value in VIEWS;

export function MapPage() {
  usePageTitle('Carte');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Carte des shops</h1>
        <p className={ui.lead}>
          Une île par commerçant, dans l'ordre de leurs coordonnées en jeu mais rapprochées. Plus
          elle est grande, plus il a de shops ouverts.
        </p>
      </header>
      <MarketView>{(catalog) => <Explorer catalog={catalog} />}</MarketView>
    </div>
  );
}

/** Vue, filtres et île ouverte vivent dans l'adresse, pour les liens depuis les autres pages. */
function Explorer({ catalog }: { catalog: Catalog }) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const viewParam = params.get('vue');
  const view = isView(viewParam) ? viewParam : 'tout';
  const category = params.get('categorie') ?? '';
  const item = catalog.byId.get(params.get('objet') ?? '');

  const setParam = (changes: Record<string, string>) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };
  const select = (name: string) => {
    setParam({ joueur: name });
  };

  const islands = useMemo(() => layoutArchipelago(catalog.items), [catalog]);
  const entries = useShoppingList();
  const tour = useMemo(() => orderStops(planShopping(entries, catalog).stops), [entries, catalog]);
  const badges = useMemo(
    () => badgesFor(view, catalog, islands, tour),
    [view, catalog, islands, tour],
  );

  const player = params.get('joueur')?.toLowerCase();
  const selected = islands.find(({ merchant }) => merchant.name.toLowerCase() === player) ?? null;
  const matches = query.trim() ? new Set(searchItems(catalog.items, query)) : null;
  const filters: ((island: Island) => boolean)[] = [
    ...(badges ? [({ merchant }: Island) => badges.has(merchant.name)] : []),
    ...(category ? [({ categories }: Island) => categories.some((name) => name === category)] : []),
    ...(item ? [sells((sold) => sold === item)] : []),
    ...(matches
      ? [
          (island: Island) =>
            island.merchant.name.toLowerCase().includes(query.trim().toLowerCase()) ||
            sells((sold) => matches.has(sold))(island),
        ]
      : []),
  ];
  const found =
    filters.length > 0 ? islands.filter((island) => filters.every((test) => test(island))) : null;
  const side = selected ? (
    <IslandCard
      key={selected.merchant.name}
      merchant={selected.merchant}
      isFeatured={(listing) =>
        listing.item === item ||
        matches?.has(listing.item) === true ||
        (category !== '' && categoryOf(listing.item.material) === category)
      }
      onClose={() => {
        select('');
      }}
    />
  ) : view === 'tournee' ? (
    <TourPanel stops={tour} onSelect={select} />
  ) : null;

  return (
    <section className={ui.section} aria-label="Carte">
      <div className={ui.actions} role="group" aria-label="Vue">
        {Object.entries(VIEWS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={ui.buttonQuiet}
            aria-pressed={view === key}
            onClick={() => {
              setParam({ vue: key === 'tout' ? '' : key, joueur: '' });
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className={styles.filters}>
        <input
          type="search"
          className={ui.input}
          aria-label="Chercher un objet ou un commerçant sur la carte"
          placeholder="Objet ou commerçant"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        <select
          className={ui.input}
          aria-label="Catégorie"
          value={category}
          onChange={(event) => {
            setParam({ categorie: event.target.value });
          }}
        >
          <option value="">Toutes les catégories</option>
          {CATEGORIES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </div>
      {found && (
        <Notice role="status">
          <p>
            {found.length > 0
              ? `${plural(found.length, 'île')}${item ? ` : ${item.name}` : ''}`
              : emptyMessage(view)}{' '}
            <button
              type="button"
              className={styles.reset}
              onClick={() => {
                setQuery('');
                setParams({}, { replace: true, preventScrollReset: true });
              }}
            >
              Tout montrer
            </button>
          </p>
        </Notice>
      )}
      <div className={side ? styles.split : undefined}>
        <World
          islands={islands}
          found={found}
          selected={selected}
          badges={badges}
          route={view === 'tournee' ? tour.map(({ owner }) => owner) : []}
          onSelect={select}
        />
        {side}
      </div>
      <ul className={`${styles.legend} ${ui.muted}`} aria-label="Couleur des étals">
        {CATEGORIES.map((name) => (
          <li key={name}>
            <span
              className={styles.swatch}
              style={{ background: `rgb(${CATEGORY_COLORS[name].join(' ')})` }}
            />
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}

const sells =
  (test: (item: Catalog['items'][number]) => boolean) =>
  ({ merchant }: Island): boolean =>
    merchant.shops.some(({ item, offer }) => offer.side === 'sell' && test(item));

/** Étiquette de chaque île concernée par la vue ; null quand la vue montre tout. */
function badgesFor(
  view: View,
  { items }: Catalog,
  islands: readonly Island[],
  tour: readonly Stop[],
): ReadonlyMap<string, string> | null {
  switch (view) {
    case 'tout':
      return null;
    case 'affaires': {
      const badges = new Map<string, string>();
      // Les affaires arrivent de la meilleure à la moins bonne : on garde la première par vendeur.
      for (const { offer, discount } of findBargains(items)) {
        if (offer.source === 'shop' && !badges.has(offer.owner)) {
          badges.set(offer.owner, `−${formatPercent(discount)}`);
        }
      }
      return badges;
    }
    case 'rachats':
      return new Map(
        islands.flatMap(({ merchant }) => {
          const count = merchant.shops.filter(({ offer }) => offer.side === 'buy').length;
          return count > 0 ? [[merchant.name, plural(count, 'rachat')]] : [];
        }),
      );
    case 'tournee':
      return new Map(tour.map(({ owner }, index) => [owner, String(index + 1)]));
  }
}

function emptyMessage(view: View): string {
  return view === 'tournee' ? 'Ta liste de courses est vide.' : 'Aucune île ne correspond.';
}
