import type { Item } from './types';

export interface SaleSimulation {
  /** Place parmi les shops vendeurs en stock, toi compris. */
  rank: number;
  competitors: number;
  revenue: number;
  /** Écart avec le prix conseillé ; null s'il est inconnu. */
  gap: number | null;
  /** Jours pour tout vendre une fois les shops moins chers vidés ; null sans vente récente. */
  days: number | null;
}

export function simulateSale(item: Item, price: number, quantity: number): SaleSimulation {
  const cheaper = item.sellers.filter(({ unitPrice }) => unitPrice < price);
  const soldBefore = cheaper.reduce((sum, offer) => sum + offer.quantity, 0);
  const dailySales = (item.history?.volume ?? 0) / 7;
  return {
    rank: cheaper.length + 1,
    competitors: item.sellers.length,
    revenue: price * quantity,
    gap: item.estimate ? price / item.estimate.price - 1 : null,
    days: dailySales > 0 ? (soldBefore + quantity) / dailySales : null,
  };
}

/** Juste sous le shop le moins cher, sans descendre à moins de 80 % du prix conseillé. */
export function suggestSalePrice({ sellers, estimate }: Item): number | null {
  const cheapest = sellers[0]?.unitPrice;
  if (!estimate) return cheapest ?? null;
  if (cheapest === undefined || cheapest > estimate.price) return estimate.price;
  const floor = estimate.price * 0.8;
  return cheapest < floor ? floor : roundPrice(cheapest * 0.98);
}

const roundPrice = (price: number): number =>
  price >= 100 ? Math.floor(price) : Math.floor(price * 100) / 100;
