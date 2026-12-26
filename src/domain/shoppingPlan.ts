import type { Catalog } from './catalog';
import type { Item, Offer } from './types';

export interface ListEntry {
  itemId: string;
  /** Gardé pour pouvoir nommer un objet qui n'est plus en vente. */
  name: string;
  quantity: number;
}

export interface Purchase {
  item: Item;
  offer: Offer;
  quantity: number;
  cost: number;
}

/** Tous les achats à faire chez un même joueur. */
export interface Stop {
  owner: string;
  purchases: Purchase[];
  cost: number;
}

export interface ShoppingPlan {
  stops: Stop[];
  missing: { entry: ListEntry; quantity: number }[];
  total: number;
}

/** Prend chaque objet dans les shops les moins chers, puis regroupe les achats par vendeur. */
export function planShopping(entries: readonly ListEntry[], catalog: Catalog): ShoppingPlan {
  const purchases: Purchase[] = [];
  const missing: ShoppingPlan['missing'] = [];

  for (const entry of entries) {
    const item = catalog.byId.get(entry.itemId);
    let remaining = entry.quantity;
    for (const offer of item?.sellers ?? []) {
      if (!item || remaining === 0) break;
      const quantity = Math.min(remaining, offer.quantity);
      purchases.push({ item, offer, quantity, cost: quantity * offer.unitPrice });
      remaining -= quantity;
    }
    if (remaining > 0) missing.push({ entry, quantity: remaining });
  }

  const stops = [...Map.groupBy(purchases, ({ offer }) => offer.owner)]
    .map(([owner, group]) => ({ owner, purchases: group, cost: sumCosts(group) }))
    .sort((a, b) => b.cost - a.cost);

  return { stops, missing, total: sumCosts(purchases) };
}

const sumCosts = (purchases: readonly Purchase[]): number =>
  purchases.reduce((sum, { cost }) => sum + cost, 0);
