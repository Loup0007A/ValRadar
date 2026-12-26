import { Link, useParams } from 'react-router';
import { useMarket } from '@/api/queries';
import { MarketView } from '@/components/MarketView';
import { Notice } from '@/components/Notice';
import { PixelIcon } from '@/components/pixel/PixelIcon';
import type { Item } from '@/domain/types';
import { plural } from '@/lib/format';
import { usePageTitle } from '@/lib/usePageTitle';
import ui from '@/styles/ui.module.css';
import { EstimatePanel } from './EstimatePanel';
import { OfferList } from './OfferList';
import { PriceHistory } from './PriceHistory';
import { SaleSimulator } from './SaleSimulator';
import { WatchForm } from '@/features/watch/WatchForm';

export function ItemPage() {
  const { itemId = '' } = useParams();
  const name = useMarket().data?.catalog.byId.get(itemId)?.name;
  usePageTitle(name ?? 'Objet');

  return (
    <MarketView>
      {(catalog) => {
        const item = catalog.byId.get(itemId);
        return item ? <ItemDetails key={item.id} item={item} /> : <UnknownItem />;
      }}
    </MarketView>
  );
}

function ItemDetails({ item }: { item: Item }) {
  const isUnavailable = item.sellers.length + item.buyers.length + item.auctions.length === 0;
  return (
    <div className={ui.page}>
      <header className={ui.header}>
        <Link to="/objets" className={ui.muted}>
          Tous les objets
        </Link>
        <div className={ui.titleRow}>
          <h1>{item.name}</h1>
          {item.sellers.length > 1 && (
            <Link
              to={`/carte?${new URLSearchParams({ objet: item.id }).toString()}`}
              className={ui.buttonQuiet}
            >
              <PixelIcon name="map" color="#5da84f" />
              Voir ses shops sur la carte
            </Link>
          )}
        </div>
      </header>
      <EstimatePanel item={item} />
      {isUnavailable && <Notice>Aucune offre en ce moment : tous les shops sont vides.</Notice>}
      <OfferList title="Où l'acheter" offers={item.sellers} quantityLabel="en stock" />
      <OfferList title="À l'hôtel des ventes" offers={item.auctions} quantityLabel="dans le lot" />
      <OfferList title="Où le vendre" offers={item.buyers} quantityLabel="encore acceptés" />
      <PriceHistory itemId={item.id} />
      <div className={ui.columns}>
        <section className={ui.section}>
          <h2>Simuler une vente</h2>
          <div className={ui.panel}>
            <SaleSimulator item={item} />
          </div>
        </section>
        <section className={ui.section}>
          <h2>Suivre le prix</h2>
          <div className={ui.panel}>
            <WatchForm item={item} />
          </div>
        </section>
      </div>
      {!isUnavailable && item.idle.length > 0 && (
        <p className={ui.muted}>
          {plural(item.idle.length, 'shop vide ou plein', 'shops vides ou pleins')} non affiché
          {item.idle.length > 1 && 's'}.
        </p>
      )}
    </div>
  );
}

function UnknownItem() {
  return (
    <Notice>
      <p>Cet objet n'est plus dans aucun shop ni à l'hôtel des ventes.</p>
      <Link to="/objets" className={ui.buttonQuiet}>
        Chercher un autre objet
      </Link>
    </Notice>
  );
}
