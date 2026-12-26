import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { ItemLink } from '@/components/ItemLink';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { PlayerLink } from '@/components/PlayerLink';
import { StatRow } from '@/components/StatRow';
import type { Catalog } from '@/domain/catalog';
import { adviseMerchant, findMerchant, type Advice } from '@/domain/merchants';
import type { WatchStatus } from '@/domain/watch';
import { PlayerSearch } from '@/features/profile/PlayerSearch';
import { useWatchStatuses } from '@/features/watch/useWatchStatuses';
import { useWatchlist } from '@/features/watch/watchStore';
import {
  formatChange,
  formatCompactMoney,
  formatGap,
  formatMoney,
  formatNumber,
} from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { setMe, useMe } from './meStore';

export function MySpacePage() {
  usePageTitle('Mon espace');
  const me = useMe();
  return (
    <div className={ui.page}>
      <header className={ui.titleRow}>
        <h1>Mon espace</h1>
        {me && (
          <div className={ui.actions}>
            <PlayerLink name={me} size={32} />
            <button
              type="button"
              className={ui.buttonQuiet}
              onClick={() => {
                setMe('');
              }}
            >
              Changer de pseudo
            </button>
          </div>
        )}
      </header>
      {me ? (
        <MarketView>{(catalog) => <MyShops catalog={catalog} name={me} />}</MarketView>
      ) : (
        <section className={`${ui.panel} ${ui.section}`}>
          <h2>Qui es-tu sur Valane ?</h2>
          <p className={ui.lead}>
            ValRadar surveillera tes shops : stocks vides, prix trop hauts ou trop bas, concurrents
            moins chers. Ton pseudo reste dans ce navigateur.
          </p>
          <PlayerSearch label="Ton pseudo" action="Analyser mes shops" onPick={setMe} />
        </section>
      )}
      <Watchlist />
    </div>
  );
}

function MyShops({ catalog, name }: { catalog: Catalog; name: string }) {
  const merchant = findMerchant(catalog.items, name);
  if (!merchant) {
    return (
      <Notice>
        <p>Aucun shop ni annonce au nom de {name}. Voici ce qui se vend bien en ce moment.</p>
        <Link to="/affaires" className={ui.buttonQuiet}>
          Voir quoi mettre en vente
        </Link>
      </Notice>
    );
  }
  const advices = adviseMerchant(merchant);
  return (
    <>
      <StatRow
        stats={[
          {
            label: 'Shops ouverts',
            value: formatNumber(merchant.shops.length),
            detail: `${formatNumber(merchant.idle.length)} à l'arrêt`,
          },
          {
            label: 'Stock en vente',
            value: formatCompactMoney(merchant.stockValue),
            detail: 'shops et hôtel des ventes',
          },
          {
            label: 'À corriger',
            value: formatNumber(advices.length),
            detail: advices.length > 0 ? 'détaillé ci-dessous' : 'tout est en ordre',
          },
        ]}
      />
      {advices.length > 0 && (
        <section className={ui.section}>
          <h2>Quoi faire pour vendre plus</h2>
          <ul className={ui.rows}>
            {advices.map((advice) => (
              <li key={advice.listing.offer.id}>
                <AdviceLink advice={advice} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function AdviceLink({ advice }: { advice: Advice }) {
  const { item, offer } = advice.listing;
  const { title, reason } = explain(advice);
  return (
    <ItemLink item={item} detail={reason}>
      <p>
        <strong>{title}</strong>
      </p>
      <p className={ui.muted}>ton prix : {formatMoney(offer.unitPrice)}</p>
    </ItemLink>
  );
}

function explain(advice: Advice): { title: string; reason: ReactNode } {
  const { offer, item } = advice.listing;
  switch (advice.kind) {
    case 'refill':
      return {
        title: 'Remplis',
        reason: item.history
          ? `Shop vide. ${formatNumber(item.history.volume)} vendus sur le serveur en 7 jours`
          : 'Shop vide',
      };
    case 'tooExpensive':
      return {
        title: 'Baisse',
        reason: `${formatGap(offer.unitPrice / advice.fairPrice - 1)} du prix conseillé, ${formatMoney(advice.fairPrice)}`,
      };
    case 'tooCheap':
      return {
        title: 'Augmente',
        reason: `${formatGap(offer.unitPrice / advice.fairPrice - 1)} du prix conseillé, ${formatMoney(advice.fairPrice)}`,
      };
    case 'undercut':
      return {
        title: 'Concurrence',
        reason: `${advice.rival.owner} vend à ${formatMoney(advice.rival.unitPrice)}`,
      };
  }
}

function Watchlist() {
  const isEmpty = useWatchlist().length === 0;
  const statuses = useWatchStatuses();
  return (
    <section className={ui.section}>
      <header>
        <h2>Objets suivis</h2>
        <p className={ui.muted}>Prix le plus bas, et son évolution depuis que tu suis l'objet.</p>
      </header>
      {isEmpty ? (
        <Notice>
          <p>Ouvre un objet et choisis « Suivre cet objet » pour voir ici son prix évoluer.</p>
          <Link to="/objets" className={ui.buttonQuiet}>
            Chercher un objet
          </Link>
        </Notice>
      ) : (
        <ul className={ui.rows}>
          {statuses.map((status) => (
            <li key={status.entry.itemId}>
              <WatchRow status={status} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function WatchRow({
  status: { entry, item, cheapest, change, isTriggered },
}: {
  status: WatchStatus;
}) {
  if (!item) return <p className={ui.rowText}>{entry.name} n'est plus en vente nulle part.</p>;
  return (
    <ItemLink
      item={item}
      detail={
        isTriggered ? (
          <span className={ui.good}>Alerte atteinte, sous {formatMoney(entry.target ?? 0)}</span>
        ) : entry.target ? (
          `Alerte sous ${formatMoney(entry.target)}`
        ) : (
          'Sans alerte'
        )
      }
    >
      <p className={ui.price}>{cheapest === null ? 'En rupture' : formatMoney(cheapest)}</p>
      {change !== null && Math.abs(change) >= 0.005 && (
        <p className={ui.muted}>{formatChange(change)}</p>
      )}
    </ItemLink>
  );
}
