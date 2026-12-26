import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { BlockArt } from '@/components/BlockArt';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import type { Catalog } from '@/domain/catalog';
import { findBargains } from '@/domain/deals';
import { BargainRow } from '@/features/deals/DealRows';
import { SearchField } from '@/features/items/SearchField';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import styles from './HomePage.module.css';

const PREVIEW_COUNT = 4;

export function HomePage() {
  usePageTitle();
  return (
    <div className={ui.page}>
      <Hero />
      <section className={ui.section}>
        <header className={styles.sectionHeader}>
          <h2>Bonnes affaires du moment</h2>
          <Link to="/affaires">Voir toutes les affaires</Link>
        </header>
        <MarketView>{(catalog) => <TopBargains catalog={catalog} />}</MarketView>
      </section>
      <nav className={styles.tools} aria-label="Autres outils">
        <Link to="/liste" className={`${ui.panel} ${styles.tool}`}>
          <h2>Préparer mes courses</h2>
          <p className={ui.muted}>Le budget et les shops à visiter pour toute une liste.</p>
        </Link>
        <Link to="/duel" className={`${ui.panel} ${styles.tool}`}>
          <h2>Comparer deux joueurs</h2>
          <p className={ui.muted}>Argent, niveau, temps de jeu et guilde côte à côte.</p>
        </Link>
      </nav>
    </div>
  );
}

function Hero() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  return (
    <section className={styles.hero}>
      <div className={styles.pitch}>
        <h1>Achète moins cher, vends au bon prix.</h1>
        <p className={ui.lead}>
          ValRadar lit les shops et l'hôtel des ventes de Valane pour te dire combien vaut un objet
          et où le trouver.
        </p>
        <form
          role="search"
          className={styles.search}
          onSubmit={(event) => {
            event.preventDefault();
            void navigate({ pathname: '/objets', search: `?${new URLSearchParams({ q: query })}` });
          }}
        >
          <SearchField value={query} onChange={setQuery} />
          <button type="submit" className={ui.button}>
            Chercher
          </button>
        </form>
      </div>
      <BlockArt className={styles.art} />
    </section>
  );
}

function TopBargains({ catalog }: { catalog: Catalog }) {
  const bargains = findBargains(catalog.items).slice(0, PREVIEW_COUNT);
  if (bargains.length === 0) {
    return <Notice>Rien d'intéressant pour l'instant. La page se met à jour toute seule.</Notice>;
  }
  return (
    <ul className={ui.rows}>
      {bargains.map((bargain) => (
        <BargainRow key={bargain.offer.id} bargain={bargain} />
      ))}
    </ul>
  );
}
