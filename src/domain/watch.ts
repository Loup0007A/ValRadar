import type { Catalog } from './catalog';
import type { Item } from './types';

export interface WatchEntry {
  itemId: string;
  name: string;
  /** Prix le plus bas au moment où le suivi a commencé. */
  startPrice: number | null;
  /** Prix sous lequel prévenir ; null sans alerte. */
  target: number | null;
}

export interface WatchStatus {
  entry: WatchEntry;
  item: Item | null;
  cheapest: number | null;
  change: number | null;
  isTriggered: boolean;
}

export function cheapestPrice(item: Item): number | null {
  const prices = [item.sellers[0], item.auctions[0]].flatMap((offer) =>
    offer ? [offer.unitPrice] : [],
  );
  return prices.length > 0 ? Math.min(...prices) : null;
}

export function checkWatches(entries: readonly WatchEntry[], catalog: Catalog): WatchStatus[] {
  return entries.map((entry) => {
    const item = catalog.byId.get(entry.itemId) ?? null;
    const cheapest = item && cheapestPrice(item);
    return {
      entry,
      item,
      cheapest,
      change: cheapest !== null && entry.startPrice ? cheapest / entry.startPrice - 1 : null,
      isTriggered: cheapest !== null && entry.target !== null && cheapest <= entry.target,
    };
  });
}
