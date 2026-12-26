import type { ReactNode } from 'react';
import { Notice } from '@/components/Notice';
import { PlayerLink } from '@/components/PlayerLink';
import { ItemIcon } from '@/components/pixel/ItemIcon';
import type { Confidence, Estimate, History, Item } from '@/domain/types';
import { formatMoney, formatNumber, formatPercent, plural } from '@/lib/format';
import ui from '@/styles/ui.module.css';
import { AddToList } from './AddToList';
import styles from './EstimatePanel.module.css';

const CONFIDENCE_LABELS: Record<Confidence, string> = {
  high: 'Prix fiable',
  medium: 'Prix indicatif',
  low: 'Prix fragile',
};

export function EstimatePanel({ item }: { item: Item }) {
  const { estimate, history, identity } = item;
  const cheapest = item.sellers[0] ?? item.auctions[0];
  const bestBuyer = item.buyers[0];

  return (
    <section className={`${ui.panel} ${styles.panel}`} aria-label="Prix conseillé">
      <div className={styles.summary}>
        <ItemIcon material={item.material} large />
        {estimate ? (
          <div>
            <p>Prix conseillé à l'unité</p>
            <p className={styles.price}>{formatMoney(estimate.price)}</p>
            <p className={ui.muted}>
              {CONFIDENCE_LABELS[estimate.confidence]}, {describeBasis(estimate)}
            </p>
          </div>
        ) : (
          <p>Pas assez de données pour conseiller un prix.</p>
        )}
        {item.sellers.length > 0 && <AddToList item={item} />}
      </div>
      {identity === 'mixed' && (
        <Notice tone="warning">
          Plusieurs objets différents portent ce nom, et l'API ne permet pas de les distinguer.
          Vérifie le contenu en jeu avant de payer.
        </Notice>
      )}
      <dl className={styles.facts}>
        <Fact
          label="Pour l'acheter"
          detail={cheapest && <PlayerLink name={cheapest.owner} size={16} />}
        >
          {cheapest ? `dès ${formatMoney(cheapest.unitPrice)}` : 'En rupture'}
        </Fact>
        {bestBuyer && (
          <Fact
            label="Pour le vendre tout de suite"
            detail={<PlayerLink name={bestBuyer.owner} size={16} />}
          >
            {formatMoney(bestBuyer.unitPrice)}
          </Fact>
        )}
        {history && (
          <Fact label="Vendus en 7 jours" detail={describeTrend(history)}>
            {formatNumber(history.volume)}
          </Fact>
        )}
      </dl>
    </section>
  );
}

interface FactProps {
  label: string;
  detail: ReactNode;
  children: ReactNode;
}

function Fact({ label, detail, children }: FactProps) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span className={ui.price}>{children}</span>
        <span className={ui.muted}>{detail}</span>
      </dd>
    </div>
  );
}

function describeTrend({ average, average24h }: History): string {
  if (average24h === null) return 'aucune vente ces dernières 24 h';
  const change = average24h / average - 1;
  if (Math.abs(change) < 0.01) return "prix stable aujourd'hui";
  return `${formatPercent(Math.abs(change))} ${change > 0 ? 'plus cher' : 'moins cher'} aujourd'hui`;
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
