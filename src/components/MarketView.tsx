import type { ReactNode } from 'react';
import { useMarket, type Market } from '@/api/queries';
import type { Catalog } from '@/domain/catalog';
import ui from '@/styles/ui.module.css';
import { Notice } from './Notice';

const MISSING_LABELS: Record<Market['missing'][number], string> = {
  auctions: "Les annonces de l'hôtel des ventes ne répondent pas : seuls les shops sont affichés.",
  history:
    "L'historique des ventes ne répond pas : les prix viennent seulement des offres en cours.",
};

/** Affiche son contenu une fois le marché chargé, et prend en charge l'attente et les pannes. */
export function MarketView({ children }: { children: (catalog: Catalog) => ReactNode }) {
  const { data, isPending, refetch, isFetching } = useMarket();

  if (data) {
    return (
      <>
        {data.missing.map((source) => (
          <Notice key={source} tone="warning">
            {MISSING_LABELS[source]}
          </Notice>
        ))}
        {children(data.catalog)}
      </>
    );
  }
  if (isPending) return <Notice role="status">Lecture des shops et de l'hôtel des ventes…</Notice>;
  return (
    <Notice tone="warning" role="alert">
      <p>Les données de Valane sont injoignables. Vérifie ta connexion, puis réessaie.</p>
      <button
        type="button"
        className={ui.buttonQuiet}
        disabled={isFetching}
        onClick={() => void refetch()}
      >
        Réessayer
      </button>
    </Notice>
  );
}
