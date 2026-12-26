import { useDeferredValue } from 'react';
import { useSearchParams } from 'react-router';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { searchItems, type Catalog } from '@/domain/catalog';
import { plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { ItemRow } from './ItemRow';
import { SearchField } from './SearchField';

export function ItemsPage() {
  usePageTitle('Objets');
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const deferredQuery = useDeferredValue(query);

  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Combien ça vaut ?</h1>
        <p className={ui.lead}>
          Le prix affiché vient des ventes des 7 derniers jours ou, à défaut, des offres en cours.
        </p>
      </header>
      <section className={ui.section} aria-label="Recherche">
        <SearchField
          value={query}
          onChange={(value) => {
            setParams(value ? { q: value } : {}, { replace: true });
          }}
        />
        <MarketView>{(catalog) => <Results catalog={catalog} query={deferredQuery} />}</MarketView>
      </section>
    </div>
  );
}

function Results({ catalog, query }: { catalog: Catalog; query: string }) {
  const items = searchItems(catalog.items, query);
  if (items.length === 0) {
    return (
      <Notice role="status">
        Aucun shop ni aucune annonce pour « {query} ». Essaie un nom plus court, en français.
      </Notice>
    );
  }
  return (
    <>
      <p className={ui.muted} role="status">
        {plural(items.length, 'objet')}
      </p>
      <ul className={ui.rows}>
        {items.map((item) => (
          <li key={item.id}>
            <ItemRow item={item} />
          </li>
        ))}
      </ul>
    </>
  );
}
