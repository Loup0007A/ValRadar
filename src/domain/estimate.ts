import type { Confidence, Estimate, History, Identity, Offer } from './types';

const MIN_OFFERS_FOR_MEDIUM = 3;
/** Au-delà de cet écart entre la moins chère et la plus chère, les offres ne disent rien du prix. */
const MAX_SPREAD_FOR_MEDIUM = 5;
const MIN_SALES_FOR_MEDIUM = 3;
const MIN_SALES_FOR_HIGH = 10;

export function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = values.toSorted((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? 0) + upper) / 2;
}

interface EstimateInput {
  identity: Identity;
  history: History | null;
  sellers: readonly Offer[];
  auctions: readonly Offer[];
  /** Vrai si toutes les annonces portent sur exactement le même objet. */
  auctionsComparable: boolean;
}

/** Les ventes réelles priment ; à défaut, la médiane des prix demandés, jamais jugée très fiable. */
export function estimatePrice(input: EstimateInput): Estimate | null {
  const { history } = input;
  if (history) {
    return {
      price: history.median,
      confidence: confidenceFromSales(history.sales),
      basis: 'history',
      sampleSize: history.sales,
    };
  }
  const fromShops = input.identity === 'mixed' ? null : fromOffers(input.sellers, 'shops');
  const fromAuctions = input.auctionsComparable ? fromOffers(input.auctions, 'auctions') : null;
  if (!fromShops || !fromAuctions) return fromShops ?? fromAuctions;
  return fromAuctions.sampleSize > fromShops.sampleSize ? fromAuctions : fromShops;
}

function confidenceFromSales(sales: number): Confidence {
  if (sales >= MIN_SALES_FOR_HIGH) return 'high';
  return sales >= MIN_SALES_FOR_MEDIUM ? 'medium' : 'low';
}

function fromOffers(offers: readonly Offer[], basis: 'shops' | 'auctions'): Estimate | null {
  const prices = offers.map((offer) => offer.unitPrice);
  const price = median(prices);
  if (price === null) return null;
  const isCoherent = Math.max(...prices) <= Math.min(...prices) * MAX_SPREAD_FOR_MEDIUM;
  return {
    price,
    confidence: offers.length >= MIN_OFFERS_FOR_MEDIUM && isCoherent ? 'medium' : 'low',
    basis,
    sampleSize: offers.length,
  };
}
