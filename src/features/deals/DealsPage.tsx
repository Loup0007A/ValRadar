import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import type { Catalog } from '@/domain/catalog';
import { findBargains, findResales } from '@/domain/deals';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { BargainRow, ResaleRow } from './DealRows';

export function DealsPage() {
  usePageTitle('Affaires');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Les affaires du moment</h1>
        <p className={ui.lead}>
          Vérifie toujours l'objet en jeu avant de payer : un shop a pu changer depuis la dernière
          lecture.
        </p>
      </header>
      <MarketView>{(catalog) => <Deals catalog={catalog} />}</MarketView>
    </div>
  );
}

function Deals({ catalog }: { catalog: Catalog }) {
  const bargains = findBargains(catalog.items);
  const resales = findResales(catalog.items);
  return (
    <>
      <section className={ui.section}>
        <header>
          <h2>Sous le prix conseillé</h2>
          <p className={ui.muted}>Offres au moins 20 % moins chères que le prix habituel.</p>
        </header>
        {bargains.length > 0 ? (
          <ul className={ui.rows}>
            {bargains.map((bargain) => (
              <BargainRow key={bargain.offer.id} bargain={bargain} />
            ))}
          </ul>
        ) : (
          <Notice>Rien d'intéressant pour l'instant. La page se met à jour toute seule.</Notice>
        )}
      </section>
      <section className={ui.section}>
        <header>
          <h2>À revendre</h2>
          <p className={ui.muted}>
            Objets qu'un shop vend moins cher qu'un autre ne les achète. L'acheteur doit avoir assez
            d'argent, ce que l'API ne dit pas.
          </p>
        </header>
        {resales.length > 0 ? (
          <ul className={ui.rows}>
            {resales.map((resale) => (
              <ResaleRow key={resale.item.id} resale={resale} />
            ))}
          </ul>
        ) : (
          <Notice>Aucune revente rentable en ce moment. Ces occasions sont rares.</Notice>
        )}
      </section>
    </>
  );
}
