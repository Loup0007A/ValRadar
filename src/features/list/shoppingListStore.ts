import { z } from 'zod';
import type { ListEntry } from '@/domain/shoppingPlan';
import { createPersistentStore } from '@/lib/persistentStore';

export const MAX_QUANTITY = 1_000_000;

const [store, useStore] = createPersistentStore<ListEntry[]>(
  'valradar:liste',
  z.array(
    z.object({
      itemId: z.string(),
      name: z.string(),
      quantity: z.number().int().min(1).max(MAX_QUANTITY),
    }),
  ),
  [],
);

export const useShoppingList: () => readonly ListEntry[] = useStore;

const clampQuantity = (quantity: number): number =>
  Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity) || 1));

export const shoppingList = {
  add(itemId: string, name: string, quantity: number) {
    const entries = store.get();
    const existing = entries.find((entry) => entry.itemId === itemId);
    if (existing) {
      shoppingList.setQuantity(itemId, existing.quantity + quantity);
    } else {
      store.set([...entries, { itemId, name, quantity: clampQuantity(quantity) }]);
    }
  },
  setQuantity(itemId: string, quantity: number) {
    store.set(
      store
        .get()
        .map((entry) =>
          entry.itemId === itemId ? { ...entry, quantity: clampQuantity(quantity) } : entry,
        ),
    );
  },
  remove(itemId: string) {
    store.set(store.get().filter((entry) => entry.itemId !== itemId));
  },
  replace(entries: ListEntry[]) {
    store.set(entries);
  },
};
