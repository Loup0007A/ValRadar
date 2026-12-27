import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router';
import { useMarket } from '@/api/queries';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import { useMe } from '@/features/me/meStore';
import { SearchDialog } from '@/features/search/SearchDialog';
import { useWatchNotifications, useWatchStatuses } from '@/features/watch/useWatchStatuses';
import { PlayerHead } from '@/components/PlayerLink';
import { useRestockNotifications, useShoppingPlan } from '@/features/list/useShoppingPlan';
import { useShoppingList } from '@/features/list/shoppingListStore';
import { formatTime, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import { biomeOf } from './biomes';
import styles from './Layout.module.css';

const LINKS = [
  { to: '/objets', label: 'Objets', icon: 'block', color: '#5da84f' },
  { to: '/affaires', label: 'Affaires', icon: 'bag', color: '#d9a441' },
  { to: '/marche', label: 'Marché', icon: 'chart', color: '#63d694' },
  { to: '/carte', label: 'Carte', icon: 'map', color: '#5da84f' },
  { to: '/joueurs', label: 'Joueurs', icon: 'people', color: '#6fb4e8' },
  { to: '/outils', label: 'Outils', icon: 'tool', color: '#5fd3d6' },
] as const;

export function Layout() {
  const listCount = useShoppingList().length;
  const me = useMe();
  const statuses = useWatchStatuses();
  useWatchNotifications(statuses);
  useRestockNotifications(useShoppingPlan());
  const alertCount = statuses.filter(({ isTriggered }) => isTriggered).length;
  const { dataUpdatedAt } = useMarket();
  const biome = biomeOf(useLocation().pathname);

  return (
    <div className={styles.app} data-biome={biome}>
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
              </NavLink>
            ))}
          </nav>
          <div className={styles.tools}>
            <SearchDialog className={styles.tool} />
            <NavLink to="/liste" className={styles.tool} title="Liste de courses">
              <PixelIcon name="basket" />
              <span className={ui.srOnly}>Liste de courses</span>
              <Count value={listCount} unit="objet" />
            </NavLink>
            <NavLink to="/moi" className={styles.tool} title="Mon espace">
              {me ? <PlayerHead name={me} /> : <PixelIcon name="face" color="#d9a27a" />}
              <span className={ui.srOnly}>Mon espace</span>
              <Count value={alertCount} unit="alerte" />
            </NavLink>
          </div>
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
    </div>
  );
}

function Count({ value, unit }: { value: number; unit: string }) {
  if (value === 0) return null;
  return (
    <span className={styles.count}>
      {value}
      <span className={ui.srOnly}> ({plural(value, unit)})</span>
    </span>
  );
}

/** Cadre de toutes les pages sauf l'accueil : le décor de leur univers, et le contenu par-dessus. */
export function PageLayout() {
  return (
    <div className={styles.page}>
      <div className={styles.scene} aria-hidden />
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
}
