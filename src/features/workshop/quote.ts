import type { Catalog } from '@/domain/catalog';
import { planShopping, type ShoppingPlan } from '@/domain/shoppingPlan';
import type { Item } from '@/domain/types';
import { countBlocks, type Build } from '@/domain/workshop';
import { PALETTE } from './palette';

export interface QuoteLine {
  letter: string;
  name: string;
  count: number;
  /** Null si personne ne vend ce bloc. */
  item: Item | null;
  /** Nombre de blocs en stock dans les shops, dans la limite du besoin. */
  available: number;
  cost: number;
}

export interface Quote {
  lines: QuoteLine[];
  total: number;
}

const stockOf = ({ sellers }: Item): number =>
  sellers.reduce((sum, { quantity }) => sum + quantity, 0);

/** L'objet du marché le plus proche d'un bloc : le premier matériau en vente, le mieux fourni. */
function findItem(materials: readonly string[], { items }: Catalog): Item | null {
  for (const material of materials) {
    const [best] = items
      .filter((item) => item.material === material && stockOf(item) > 0)
      .sort((a, b) => stockOf(b) - stockOf(a));
    if (best) return best;
  }
  return null;
}

/** Ce que coûterait l'île en jeu, aux prix et stocks du moment. */
export function quoteBuild(build: Build, catalog: Catalog): Quote {
  const needs = countBlocks(build).map(({ letter, count }) => {
    const entry = PALETTE.find((block) => block.letter === letter);
    return {
      letter,
      count,
      name: entry?.name ?? '',
      item: findItem(entry?.materials ?? [], catalog),
    };
  });
  const plan: ShoppingPlan = planShopping(
    needs.flatMap(({ item, count }) =>
      item
        ? [{ itemId: item.id, name: item.name, quantity: count, maxPrice: null, receipts: [] }]
        : [],
    ),
    catalog,
    { strategy: 'cheapest', budget: null, now: 0 },
  );
  const purchases = plan.stops.flatMap((stop) => stop.purchases);
  return {
    total: plan.total,
    lines: needs.map((need) => {
      const bought = purchases.filter(({ item }) => item.id === need.item?.id);
      return {
        ...need,
        available: bought.reduce((sum, { quantity }) => sum + quantity, 0),
        cost: bought.reduce((sum, { cost }) => sum + cost, 0),
      };
    }),
  };
}
