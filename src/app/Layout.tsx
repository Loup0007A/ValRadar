import { Search, ShoppingBasket, Swords, Tag } from 'lucide-react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { useMarket } from '@/api/queries';
import { useShoppingList } from '@/features/list/shoppingListStore';
import { formatTime, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './Layout.module.css';

const LINKS = [
  { to: '/objets', label: 'Objets', Icon: Search },
  { to: '/affaires', label: 'Affaires', Icon: Tag },
  { to: '/liste', label: 'Liste', Icon: ShoppingBasket },
  { to: '/duel', label: 'Duel', Icon: Swords },
];

export function Layout() {
  const listCount = useShoppingList().length;
  const { dataUpdatedAt } = useMarket();

  return (
    <>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Link to="/" className={styles.brand}>
            <img src="/favicon.svg" alt="" width={28} height={28} />
            ValRadar
          </Link>
          <nav className={styles.nav} aria-label="Navigation principale">
            {LINKS.map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} className={styles.link}>
                <Icon size={18} aria-hidden />
                {label}
                {to === '/liste' && listCount > 0 && (
                  <span className={styles.count}>
                    {listCount}
                    <span className={ui.srOnly}> ({plural(listCount, 'objet')})</span>
                  </span>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <div className={styles.garland} />

      <main className={styles.main}>
        <Outlet />
      </main>

      <footer className={styles.footer}>
        <div>
          <p>Site non officiel, sans lien avec Valane, Mojang ou Microsoft.</p>
          {dataUpdatedAt > 0 && <p>Données lues à {formatTime(dataUpdatedAt)}</p>}
        </div>
      </footer>
      <ScrollRestoration />
    </>
  );
}
