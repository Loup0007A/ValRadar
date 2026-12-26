import type { Item, Offer } from './types';

/** Une offre est une bonne affaire à partir de 20 % sous le prix estimé. */
const MIN_DISCOUNT = 0.2;

export interface Bargain {
  item: Item;
  offer: Offer;
  fairPrice: number;
  /** Entre 0 et 1. */
  discount: number;
}

export interface Resale {
  item: Item;
  from: Offer;
  to: Offer;
  quantity: number;
  unitProfit: number;
  totalProfit: number;
}

/** Offres nettement sous le prix estimé, hors estimations fragiles. */
export function findBargains(items: readonly Item[], minDiscount = MIN_DISCOUNT): Bargain[] {
  return items
    .flatMap((item) => {
      const { estimate } = item;
      if (!estimate || estimate.confidence === 'low') return [];
      // On ne compare une offre qu'à un prix tiré du même marché : d'un marché à l'autre,
      // rien ne garantit que deux objets de même nom soient identiques.
      const offers = estimate.basis === 'auctions' ? item.auctions : item.sellers;
      return offers.map((offer) => ({
        item,
        offer,
        fairPrice: estimate.price,
        discount: 1 - offer.unitPrice / estimate.price,
      }));
    })
    .filter(({ discount }) => discount >= minDiscount)
    .sort((a, b) => b.discount - a.discount);
}

/** Meilleur aller-retour par objet : acheter au shop le moins cher, revendre au mieux payé. */
export function findResales(items: readonly Item[]): Resale[] {
  return items
    .flatMap((item) => {
      const from = item.sellers[0];
      const to = item.buyers[0];
      if (item.identity !== 'same' || !from || !to || to.unitPrice <= from.unitPrice) return [];
      const quantity = Math.min(from.quantity, to.quantity);
      const unitProfit = to.unitPrice - from.unitPrice;
      return [{ item, from, to, quantity, unitProfit, totalProfit: unitProfit * quantity }];
    })
    .sort((a, b) => b.totalProfit - a.totalProfit);
}
