import type { ListEntry } from '@/domain/shoppingPlan';
import type { Catalog } from '@/domain/catalog';
import { MAX_QUANTITY } from './shoppingListStore';

const MAX_ENTRIES = 100;

/** « cactus--cactus:64,sand--sable:10 » : assez court pour un lien Discord. */
export const encodeList = (entries: readonly ListEntry[]): string =>
  entries.map(({ itemId, quantity }) => `${itemId}:${quantity}`).join(',');

/** Ne garde que les objets connus : un lien vient de n'importe qui. */
export function decodeList(text: string, catalog: Catalog): ListEntry[] {
  return text
    .split(',')
    .slice(0, MAX_ENTRIES)
    .flatMap((part) => {
      const [itemId = '', amount] = part.split(':');
      const item = catalog.byId.get(itemId);
      const quantity = Number(amount);
      return item && Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY
        ? [{ itemId, name: item.name, quantity }]
        : [];
    });
}
