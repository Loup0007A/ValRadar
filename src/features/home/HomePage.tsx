import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BargainLink, ShortageLink } from '@/features/deals/DealLinks';
import { SearchBox } from '@/features/search/SearchBox';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import type { SpriteName } from '@/components/pixel/sprites';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import type { Catalog } from '@/domain/catalog';
import { findBargains } from '@/domain/deals';
import { findShortages } from '@/domain/trade';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import styles from './HomePage.module.css';

const PREVIEW_COUNT = 5;

export function HomePage() {
  usePageTitle();
  return (
    <main>
      <section className={styles.hero}>
        <div className={styles.pitch}>
          <h1>Le juste prix sur Valane</h1>
          <p>Combien vaut un objet, qui le vend le moins cher et quoi mettre dans ton shop.</p>
          <SearchBox floating />
        </div>
      </section>
      <div className={styles.content}>
        <MarketView>{(catalog) => <Highlights catalog={catalog} />}</MarketView>
        <Tools />
      </div>
    </main>
  );
}

const TOOLS: { to: string; icon: SpriteName; color: string; title: string; text: string }[] = [
  {
    to: '/moi',
    icon: 'face',
    color: '#d9a27a',
    title: 'Mes shops',
    text: 'Quoi remplir, quel prix changer et qui te fait concurrence.',
  },
  {
    to: '/carte',
    icon: 'map',
    color: '#5da84f',
    title: 'La carte des shops',
    text: 'Tous les commerçants de Valane sur un archipel à explorer.',
  },
  {
    to: '/jeu',
    icon: 'dice',
    color: '#d3dcd7',
    title: 'Plus cher ou moins cher ?',
    text: 'Connais-tu vraiment les prix du serveur ?',
  },
];

function Tools() {
  return (
    <nav className={styles.tools} aria-label="Autres outils">
      {TOOLS.map(({ to, icon, color, title, text }) => (
        <Link key={to} to={to} className={`${ui.panel} ${styles.tool}`}>
          <PixelIcon name={icon} color={color} size={48} />
          <div>
            <h2>{title}</h2>
            <p className={ui.muted}>{text}</p>
          </div>
        </Link>
      ))}
    </nav>
  );
}

function Highlights({ catalog }: { catalog: Catalog }) {
  const bargains = findBargains(catalog.items).slice(0, PREVIEW_COUNT);
  const shortages = findShortages(catalog.items).slice(0, PREVIEW_COUNT);
  return (
    <div className={ui.columns}>
      <Highlight title="À acheter maintenant" empty="Aucune offre sous le prix habituel.">
        {bargains.map((bargain) => (
          <li key={bargain.offer.id}>
            <BargainLink bargain={bargain} />
          </li>
        ))}
      </Highlight>
      <Highlight title="À mettre en vente" empty="Aucun objet demandé ne manque.">
        {shortages.map((shortage) => (
          <li key={shortage.item.id}>
            <ShortageLink shortage={shortage} />
          </li>
        ))}
      </Highlight>
    </div>
  );
}

interface HighlightProps {
  title: string;
  empty: string;
  children: ReactNode[];
}

function Highlight({ title, empty, children }: HighlightProps) {
  return (
    <section className={ui.section}>
      <header className={styles.sectionHeader}>
        <h2>{title}</h2>
        <Link to="/affaires">Tout voir</Link>
      </header>
      {children.length > 0 ? <ul className={ui.rows}>{children}</ul> : <Notice>{empty}</Notice>}
    </section>
  );
}
