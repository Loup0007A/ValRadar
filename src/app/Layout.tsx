import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { useMarket } from '@/api/queries';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { useShoppingList } from '@/features/list/shoppingListStore';
import { formatTime, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import styles from './Layout.module.css';

const LINKS = [
  { to: '/objets', label: 'Objets', icon: 'block', color: '#5da84f' },
  { to: '/affaires', label: 'Affaires', icon: 'bag', color: '#d9a441' },
  { to: '/marche', label: 'Marché', icon: 'chart', color: '#63d694' },
  { to: '/joueurs', label: 'Joueurs', icon: 'people', color: '#6fb4e8' },
  { to: '/liste', label: 'Liste', icon: 'basket', color: '#a9793f' },
] as const;

export function Layout() {
  const listCount = useShoppingList().length;
  const { dataUpdatedAt } = useMarket();

  return (
    <>
      <header className={styles.header}>
        <div className={styles.bar}>
          <Link to="/" className={styles.brand}>
            <img src="/favicon.svg" alt="" width={32} height={32} />
            ValRadar
          </Link>
          <nav className={styles.nav} aria-label="Navigation principale">
            {LINKS.map(({ to, label, icon, color }) => (
              <NavLink key={to} to={to} className={styles.link}>
                <PixelIcon name={icon} color={color} />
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
        <div className={styles.garland} />
      </header>

      <Outlet />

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

/** Cadre centré de toutes les pages, sauf l'accueil dont la bannière prend toute la largeur. */
export function PageLayout() {
  return (
    <main className={styles.main}>
      <Outlet />
    </main>
  );
}
