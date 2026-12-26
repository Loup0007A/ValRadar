import { Notice } from '@/components/Notice';
import type { Confidence, Estimate, Item } from '@/domain/types';
import { formatMoney, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import { AddToList } from './AddToList';
import styles from './EstimatePanel.module.css';
import { PriceRuler } from './PriceRuler';

const CONFIDENCE_LABELS: Record<Confidence, string> = {
  high: 'Prix fiable',
  medium: 'Prix indicatif',
  low: 'Prix fragile',
};

export function EstimatePanel({ item }: { item: Item }) {
  return (
    <section className={`${ui.panel} ${styles.panel}`} aria-label="Prix conseillé">
      <div className={styles.summary}>
        {item.estimate ? (
          <div>
            <p>Prix conseillé à l'unité</p>
            <p className={`${styles.price} ${ui.number}`}>{formatMoney(item.estimate.price)}</p>
            <p className={ui.muted}>
              {CONFIDENCE_LABELS[item.estimate.confidence]}, {describeBasis(item.estimate)}
            </p>
          </div>
        ) : (
          <p>Pas assez de données pour conseiller un prix.</p>
        )}
        {item.sellers.length > 0 && <AddToList item={item} />}
      </div>
      {item.identity === 'mixed' && (
        <Notice tone="warning">
          Plusieurs objets différents portent ce nom, et l'API ne permet pas de les distinguer.
          Vérifie le contenu en jeu avant de payer.
        </Notice>
      )}
      <PriceRuler item={item} />
    </section>
  );
}

function describeBasis({ basis, sampleSize }: Estimate): string {
  switch (basis) {
    case 'history':
      return `d'après ${plural(sampleSize, 'vente')} sur 7 jours`;
    case 'shops':
      return `d'après ${plural(sampleSize, 'shop')} en stock`;
    case 'auctions':
      return `d'après ${plural(sampleSize, 'annonce')} à l'hôtel des ventes`;
  }
}
