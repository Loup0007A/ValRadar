import type { Catalog } from './catalog';
import type { Item, Offer } from './types';

/** Un achat coché par le visiteur. */
export interface Receipt {
  offerId: string;
  owner: string;
  quantity: number;
  cost: number;
  /** Date de l'achat, en millisecondes. */
  at: number;
}

export interface ListEntry {
  itemId: string;
  /** Gardé pour pouvoir nommer un objet qui n'est plus en vente. */
  name: string;
  quantity: number;
  /** Prix unitaire à ne pas dépasser ; null pour acheter à n'importe quel prix. */
  maxPrice: number | null;
  receipts: Receipt[];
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

/** « cheapest » : le moins cher, quitte à multiplier les vendeurs. « fewest » : le moins de vendeurs. */
export type Strategy = 'cheapest' | 'fewest';

export interface PlanOptions {
  strategy: Strategy;
  /** Argent disponible ; null sans limite. */
  budget: number | null;
  now: number;
}

export interface EntryStatus {
  entry: ListEntry;
  item: Item | null;
  bought: number;
  planned: number;
  /** Introuvable en stock pour l'instant. */
  unavailable: number;
  /** En stock, mais au-dessus du prix maximum de l'objet. */
  tooExpensive: number;
  /** Prix le plus bas du moment, quel que soit le prix maximum. */
  lowestPrice: number | null;
  /** Disponible, mais au-delà du budget. */
  overBudget: number;
  /** Écart entre le prix moyen prévu et le prix conseillé ; null sans repère sûr. */
  gap: number | null;
}

export interface ShoppingPlan {
  stops: Stop[];
  statuses: EntryStatus[];
  /** Reste à payer et déjà payé. */
  total: number;
  spent: number;
}

/** Le relevé de l'API a jusqu'à 5 minutes de retard : d'ici là, il compte encore ce qu'on a acheté. */
const STALE_STOCK_MS = 10 * 60_000;

export const boughtOf = ({ receipts }: ListEntry): number =>
  receipts.reduce((sum, { quantity }) => sum + quantity, 0);

/** Choisit où acheter tout ce qui manque encore, puis regroupe les achats par vendeur. */
export function planShopping(
  entries: readonly ListEntry[],
  catalog: Catalog,
  { strategy, budget, now }: PlanOptions,
): ShoppingPlan {
  const needs = entries.map((entry) => {
    const item = catalog.byId.get(entry.itemId) ?? null;
    const needed = Math.max(0, entry.quantity - boughtOf(entry));
    const available = item ? availableOffers(item, entry, now) : [];
    const maxPrice = entry.maxPrice ?? Infinity;
    return {
      entry,
      item,
      needed,
      offers: available.filter(({ unitPrice }) => unitPrice <= maxPrice),
      pricier: available.filter(({ unitPrice }) => unitPrice > maxPrice),
      lowestPrice: available[0]?.unitPrice ?? null,
    };
  });
  const preferred = strategy === 'fewest' ? chooseSellers(needs) : null;

  const purchases: Purchase[] = [];
  const statuses: EntryStatus[] = [];
  let money = budget ?? Infinity;

  for (const { entry, item, needed, offers, pricier, lowestPrice } of needs) {
    const ranked = preferred
      ? offers.toSorted((a, b) => rankOf(preferred, a) - rankOf(preferred, b))
      : offers;
    let [missing, planned, cost, blocked] = [needed, 0, 0, 0];
    for (const offer of ranked) {
      if (!item || missing === 0) break;
      const wanted = takeFrom(offer, missing);
      const affordable = takeFrom(offer, Math.min(wanted, Math.floor(money / offer.unitPrice)));
      if (affordable > 0) {
        const purchase = { item, offer, quantity: affordable, cost: affordable * offer.unitPrice };
        purchases.push(purchase);
        money -= purchase.cost;
        planned += affordable;
        cost += purchase.cost;
      }
      blocked += wanted - affordable;
      missing -= wanted;
    }
    const tooExpensive = Math.min(
      missing,
      pricier.reduce((sum, { quantity }) => sum + quantity, 0),
    );
    const estimate = item?.estimate;
    statuses.push({
      entry,
      item,
      bought: boughtOf(entry),
      planned,
      unavailable: missing - tooExpensive,
      tooExpensive,
      lowestPrice,
      overBudget: blocked,
      gap:
        estimate && estimate.confidence !== 'low' && planned > 0
          ? cost / planned / estimate.price - 1
          : null,
    });
  }

  const stops = [...Map.groupBy(purchases, ({ offer }) => offer.owner)]
    .map(([owner, group]) => ({ owner, purchases: group, cost: sumCosts(group) }))
    .sort((a, b) => b.purchases.length - a.purchases.length || b.cost - a.cost);

  return {
    stops,
    statuses,
    total: sumCosts(purchases),
    spent: entries.reduce((sum, { receipts }) => sum + sumCosts(receipts), 0),
  };
}

/** Un lot de l'hôtel des ventes s'achète en entier ou pas du tout. */
const takeFrom = ({ source, quantity }: Offer, wanted: number): number =>
  source === 'auction' ? (quantity <= wanted ? quantity : 0) : Math.min(quantity, wanted);

/** Shops et annonces du moins cher au plus cher, sans le stock que le visiteur vient de prendre. */
function availableOffers(item: Item, { receipts }: ListEntry, now: number): Offer[] {
  return [...item.sellers, ...item.auctions]
    .map((offer) => {
      const taken = receipts
        .filter(({ offerId, at }) => offerId === offer.id && now - at < STALE_STOCK_MS)
        .reduce((sum, { quantity }) => sum + quantity, 0);
      return { ...offer, quantity: offer.quantity - taken };
    })
    .filter(({ quantity }) => quantity > 0)
    .sort((a, b) => a.unitPrice - b.unitPrice);
}

interface Need {
  needed: number;
  offers: readonly Offer[];
}

/**
 * Vendeurs à préférer, dans l'ordre : à chaque tour, celui qui couvre la plus grande part de ce qui
 * reste, le moins cher en cas d'égalité.
 */
function chooseSellers(needs: readonly Need[]): string[] {
  const left = needs.map(({ needed }) => needed);
  const sellers = new Set(needs.flatMap(({ offers }) => offers.map(({ owner }) => owner)));
  const chosen: string[] = [];

  while (sellers.size > 0) {
    const scored = [...sellers].map((owner) => {
      let [coverage, cost] = [0, 0];
      const taken = needs.map(({ needed, offers }, index) => {
        let missing = left[index] ?? 0;
        for (const offer of offers) {
          if (offer.owner !== owner) continue;
          const quantity = takeFrom(offer, missing);
          missing -= quantity;
          cost += quantity * offer.unitPrice;
        }
        const quantity = (left[index] ?? 0) - missing;
        coverage += needed > 0 ? quantity / needed : 0;
        return quantity;
      });
      return { owner, coverage, cost, taken };
    });
    const [best] = scored.sort((a, b) => b.coverage - a.coverage || a.cost - b.cost);
    if (!best || best.coverage === 0) break;
    chosen.push(best.owner);
    sellers.delete(best.owner);
    best.taken.forEach((quantity, index) => {
      left[index] = (left[index] ?? 0) - quantity;
    });
  }
  return chosen;
}

const rankOf = (preferred: readonly string[], { owner }: Offer): number => {
  const rank = preferred.indexOf(owner);
  return rank < 0 ? preferred.length : rank;
};

const sumCosts = (costs: readonly { cost: number }[]): number =>
  costs.reduce((sum, { cost }) => sum + cost, 0);
