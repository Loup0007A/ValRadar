import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { BargainLink, ShortageLink } from '@/features/deals/DealLinks';
import { SearchBox } from '@/features/search/SearchBox';
import { ToolGrid } from '@/features/tools/ToolGrid';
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
        <section className={`${ui.section} ${styles.tools}`}>
          <h2>Explorer et prévoir</h2>
          <ToolGrid />
        </section>
      </div>
    </main>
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
