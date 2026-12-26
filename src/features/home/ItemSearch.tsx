import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useMarket } from '@/api/queries';
import { ItemLink } from '@/components/ItemLink';
import { ItemPrice } from '@/components/ItemPrice';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { searchItems } from '@/domain/catalog';
import ui from '@/styles/ui.module.css';
import { describeOffers } from '../items/describeOffers';
import styles from './ItemSearch.module.css';

const MAX_RESULTS = 5;

/** Montre les prix dès la frappe ; Entrée ouvre la liste complète. */
export function ItemSearch() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { data } = useMarket();
  const results =
    data && query.trim() ? searchItems(data.catalog.items, query).slice(0, MAX_RESULTS) : null;

  return (
    <form
      role="search"
      className={styles.search}
      onSubmit={(event) => {
        event.preventDefault();
        const search = query.trim() && `?${new URLSearchParams({ q: query }).toString()}`;
        void navigate({ pathname: '/objets', search });
      }}
    >
      <div className={styles.box}>
        <input
          type="search"
          className={ui.input}
          aria-label="Chercher un objet"
          placeholder="Quel objet cherches-tu ?"
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
        <button type="submit" className={ui.button} aria-label="Chercher">
          <PixelIcon name="search" />
        </button>
      </div>
      {results && (
        <ul className={`${ui.rows} ${styles.results}`}>
          {results.map((item) => (
            <li key={item.id}>
              <ItemLink item={item} detail={describeOffers(item)}>
                <ItemPrice item={item} />
              </ItemLink>
            </li>
          ))}
          {results.length === 0 && (
            <li className={styles.empty}>Aucun objet de ce nom n'est en vente.</li>
          )}
        </ul>
      )}
    </form>
  );
}
