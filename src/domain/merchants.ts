import type { Item, Offer } from './types';

export interface Listing {
  item: Item;
  offer: Offer;
}

export interface Merchant {
  name: string;
  /** Shops ouverts, vendeurs puis acheteurs. */
  shops: Listing[];
  idle: Listing[];
  auctions: Listing[];
  /** Valeur du stock en vente, pour les objets dont le prix est connu. */
  stockValue: number;
}

/**
 * Un bâton affiché à un million ne fait pas un millionnaire : sans vente réelle ni offres cohérentes,
 * l'objet ne compte pas.
 */
function valueOf({ estimate }: Item, { quantity, unitPrice }: Offer): number {
  if (!estimate || (estimate.confidence === 'low' && estimate.basis !== 'history')) return 0;
  return quantity * Math.min(unitPrice, estimate.price);
}

export function listMerchants(items: readonly Item[]): Merchant[] {
  const merchants = new Map<string, Merchant>();
  const merchantOf = ({ owner }: Offer): Merchant => {
    let merchant = merchants.get(owner);
    if (!merchant) {
      merchant = { name: owner, shops: [], idle: [], auctions: [], stockValue: 0 };
      merchants.set(owner, merchant);
    }
    return merchant;
  };

  for (const item of items) {
    for (const offer of [...item.sellers, ...item.auctions]) {
      merchantOf(offer).stockValue += valueOf(item, offer);
    }
    for (const offer of [...item.sellers, ...item.buyers]) {
      merchantOf(offer).shops.push({ item, offer });
    }
    for (const offer of item.idle) merchantOf(offer).idle.push({ item, offer });
    for (const offer of item.auctions) merchantOf(offer).auctions.push({ item, offer });
  }
  return [...merchants.values()].sort((a, b) => b.stockValue - a.stockValue);
}

export function findMerchant(items: readonly Item[], name: string): Merchant | null {
  const wanted = name.toLowerCase();
  return listMerchants(items).find((merchant) => merchant.name.toLowerCase() === wanted) ?? null;
}

export type Advice =
  | { kind: 'refill'; listing: Listing }
  | { kind: 'tooExpensive'; listing: Listing; fairPrice: number }
  | { kind: 'tooCheap'; listing: Listing; fairPrice: number }
  | { kind: 'undercut'; listing: Listing; rival: Offer };

const TOLERANCE = 0.2;

/** Ce qu'un commerçant gagnerait à corriger, du plus simple au plus discutable. */
export function adviseMerchant(merchant: Merchant): Advice[] {
  const refills = merchant.idle
    .filter(({ offer }) => offer.side === 'sell')
    .sort((a, b) => (b.item.history?.volume ?? 0) - (a.item.history?.volume ?? 0))
    .map((listing): Advice => ({ kind: 'refill', listing }));

  const pricing = merchant.shops.flatMap((listing): Advice[] => {
    const { item, offer } = listing;
    const { estimate, identity } = item;
    if (offer.side !== 'sell' || identity !== 'same') return [];

    if (estimate && estimate.confidence !== 'low') {
      const gap = offer.unitPrice / estimate.price - 1;
      if (gap <= -TOLERANCE) return [{ kind: 'tooCheap', listing, fairPrice: estimate.price }];
      if (gap >= TOLERANCE) return [{ kind: 'tooExpensive', listing, fairPrice: estimate.price }];
    }
    const rival = item.sellers.find(({ owner }) => owner !== merchant.name);
    return rival && rival.unitPrice < offer.unitPrice ? [{ kind: 'undercut', listing, rival }] : [];
  });
  return [...pricing, ...refills];
}

/** Objets dont ce commerçant est le seul vendeur en stock. */
export const monopoliesOf = ({ name, shops }: Merchant): Item[] => [
  ...new Set(
    shops
      .filter(({ item, offer }) => offer.side === 'sell' && item.auctions.length === 0)
      .filter(({ item }) => item.sellers.every(({ owner }) => owner === name))
      .map(({ item }) => item),
  ),
];

/** Écart moyen de ses prix avec les prix conseillés sûrs : −0,1 pour 10 % moins cher ; null sans repère. */
export function priceLevelOf({ shops }: Merchant): number | null {
  const gaps = shops.flatMap(({ item: { estimate, identity }, offer }) =>
    offer.side === 'sell' && identity === 'same' && estimate && estimate.confidence !== 'low'
      ? [offer.unitPrice / estimate.price - 1]
      : [],
  );
  return gaps.length > 0 ? gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length : null;
}
