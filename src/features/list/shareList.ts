import type { Load } from '@/domain/barter';
import type { Catalog } from '@/domain/catalog';
import type { ListEntry } from '@/domain/shoppingPlan';
import { MAX_QUANTITY } from './shoppingListStore';

const MAX_ENTRIES = 100;

/** « cactus--cactus:64,sand--sable:10 » : assez court pour un lien Discord. */
export const encodeLoads = (loads: readonly Load[]): string =>
  loads.map(({ itemId, quantity }) => `${itemId}:${quantity}`).join(',');

/** Ne garde que les objets connus : un lien vient de n'importe qui. */
export function decodeLoads(text: string, catalog: Catalog): Load[] {
  return text
    .split(',')
    .slice(0, MAX_ENTRIES)
    .flatMap((part) => {
      const [itemId = '', amount] = part.split(':');
      const quantity = Number(amount);
      const isValid =
        catalog.byId.has(itemId) &&
        Number.isInteger(quantity) &&
        quantity >= 1 &&
        quantity <= MAX_QUANTITY;
      return isValid ? [{ itemId, quantity }] : [];
    });
}

export const decodeList = (text: string, catalog: Catalog): ListEntry[] =>
  decodeLoads(text, catalog).map(({ itemId, quantity }) => ({
    itemId,
    name: catalog.byId.get(itemId)?.name ?? itemId,
    quantity,
    maxPrice: null,
    receipts: [],
  }));
