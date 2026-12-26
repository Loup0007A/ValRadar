import { useState, type KeyboardEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMarket } from '@/api/queries';
import { ItemLink } from '@/components/ItemLink';
import { ItemPrice } from '@/components/ItemPrice';
import { PlayerHead, profilePath } from '@/components/PlayerLink';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { searchItems, type Catalog } from '@/domain/catalog';
import { listMerchants } from '@/domain/merchants';
import { isValidName } from '@/features/duel/playerName';
import { describeOffers } from '@/features/items/describeOffers';
import ui from '@/styles/ui.module.css';
import styles from './SearchBox.module.css';

const MAX_ITEMS = 5;
const MAX_PLAYERS = 3;

interface SearchBoxProps {
  /** Les résultats passent par-dessus la page au lieu de la pousser. */
  floating?: boolean;
  onLeave?: () => void;
}

/** Objets et joueurs trouvés dès la frappe ; flèches pour choisir, Entrée pour tous les objets. */
export function SearchBox({ floating = false, onLeave }: SearchBoxProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { data } = useMarket();
  const text = query.trim();

  return (
    <form
      role="search"
      className={styles.search}
      onKeyDown={moveFocus}
      onSubmit={(event) => {
        event.preventDefault();
        const search = text && `?${new URLSearchParams({ q: text }).toString()}`;
        void navigate({ pathname: '/objets', search });
        onLeave?.();
      }}
    >
      <div className={styles.box}>
        <input
          type="search"
          className={ui.input}
          aria-label="Chercher un objet ou un joueur"
          placeholder="Un objet ou un joueur"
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
      {data && text && (
        <div
          className={`${styles.results} ${floating ? styles.floating : ''}`}
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest('a')) onLeave?.();
          }}
        >
          <Results catalog={data.catalog} query={text} />
        </div>
      )}
    </form>
  );
}

function Results({ catalog, query }: { catalog: Catalog; query: string }) {
  const items = searchItems(catalog.items, query).slice(0, MAX_ITEMS);
  const players = searchPlayers(catalog, query);
  if (items.length + players.length === 0) {
    return <p className={`${ui.rows} ${ui.rowText}`}>Rien de ce nom sur Valane.</p>;
  }
  return (
    <ul className={ui.rows}>
      {items.map((item) => (
        <li key={item.id}>
          <ItemLink item={item} detail={describeOffers(item)}>
            <ItemPrice item={item} />
          </ItemLink>
        </li>
      ))}
      {players.map((name) => (
        <li key={name}>
          <Link to={profilePath(name)} className={styles.player}>
            <PlayerHead name={name} size={32} />
            Profil de {name}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Les commerçants connus, puis le pseudo tel qu'il est écrit : tout joueur a un profil. */
function searchPlayers({ items }: Catalog, query: string): string[] {
  const needle = query.toLowerCase();
  const known = listMerchants(items)
    .map(({ name }) => name)
    .filter((name) => name.toLowerCase().includes(needle))
    .slice(0, MAX_PLAYERS);
  const isListed = known.some((name) => name.toLowerCase() === needle);
  return isValidName(query) && !isListed ? [...known, query] : known;
}

function moveFocus(event: KeyboardEvent<HTMLFormElement>) {
  const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (move === undefined) return;
  const stops = [...event.currentTarget.querySelectorAll<HTMLElement>('input, li a')];
  const next = stops[stops.findIndex((stop) => stop === document.activeElement) + move];
  if (!next) return;
  event.preventDefault();
  next.focus();
}
