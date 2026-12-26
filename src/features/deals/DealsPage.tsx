import type { ReactNode } from 'react';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import type { Catalog } from '@/domain/catalog';
import { findBargains, findResales } from '@/domain/deals';
import { findShortages } from '@/domain/trade';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { BargainLink, ResaleLink, ShortageLink } from './DealLinks';

export function DealsPage() {
  usePageTitle('Affaires');
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <h1>Affaires</h1>
        <p className={ui.lead}>
          Ouvre un objet pour voir où aller. Vérifie-le en jeu avant de payer : un shop a pu changer
          depuis la dernière lecture.
        </p>
      </header>
      <MarketView>{(catalog) => <Deals catalog={catalog} />}</MarketView>
    </div>
  );
}

function Deals({ catalog: { items } }: { catalog: Catalog }) {
  return (
    <>
      <div className={ui.columns}>
        <DealSection
          title="À acheter"
          description="Offres au moins 20 % sous le prix conseillé."
          empty="Rien d'intéressant pour l'instant. La page se met à jour toute seule."
        >
          {findBargains(items).map((bargain) => (
            <li key={bargain.offer.id}>
              <BargainLink bargain={bargain} />
            </li>
          ))}
        </DealSection>
        <DealSection
          title="À mettre en vente"
          description="Objets demandés dont les shops seront vides sous 7 jours."
          empty="Aucun objet demandé ne manque en ce moment."
        >
          {findShortages(items).map((shortage) => (
            <li key={shortage.item.id}>
              <ShortageLink shortage={shortage} />
            </li>
          ))}
        </DealSection>
      </div>
      <DealSection
        title="À revendre"
        description="Un shop vend moins cher qu'un autre n'achète. Vérifie que l'acheteur a assez d'argent."
        empty="Aucune revente rentable en ce moment. Ces occasions sont rares."
      >
        {findResales(items).map((resale) => (
          <li key={resale.item.id}>
            <ResaleLink resale={resale} />
          </li>
        ))}
      </DealSection>
    </>
  );
}

interface DealSectionProps {
  title: string;
  description: string;
  empty: string;
  children: ReactNode[];
}

function DealSection({ title, description, empty, children }: DealSectionProps) {
  return (
    <section className={ui.section}>
      <header>
        <h2>{title}</h2>
        <p className={ui.muted}>{description}</p>
      </header>
      {children.length > 0 ? <ul className={ui.rows}>{children}</ul> : <Notice>{empty}</Notice>}
    </section>
  );
}
