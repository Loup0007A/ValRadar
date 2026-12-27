import { z } from 'zod';
import type { ListEntry, Receipt, Strategy } from '@/domain/shoppingPlan';
import { createPersistentStore } from '@/lib/persistentStore';

export const MAX_QUANTITY = 1_000_000;

const receiptSchema = z.object({
  offerId: z.string(),
  owner: z.string(),
  quantity: z.number().positive(),
  cost: z.number().min(0),
  at: z.number(),
});

const [store, useStore] = createPersistentStore<ListEntry[]>(
  'valradar:liste',
  z.array(
    z.object({
      itemId: z.string(),
      name: z.string(),
      quantity: z.number().int().min(1).max(MAX_QUANTITY),
      maxPrice: z.number().positive().nullable().default(null),
      // Absent des listes enregistrées avant l'arrivée des achats cochés.
      receipts: z.array(receiptSchema).default([]),
    }),
  ),
  [],
);

export const useShoppingList: () => readonly ListEntry[] = useStore;

export interface ListPreferences {
  strategy: Strategy;
  budget: number | null;
}

const [preferences, usePreferences] = createPersistentStore<ListPreferences>(
  'valradar:liste-reglages',
  z.object({ strategy: z.enum(['cheapest', 'fewest']), budget: z.number().positive().nullable() }),
  { strategy: 'cheapest', budget: null },
);

export const useListPreferences = usePreferences;
export const setListPreferences = (changes: Partial<ListPreferences>) => {
  preferences.set({ ...preferences.get(), ...changes });
};

const clampQuantity = (quantity: number): number =>
  Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity) || 1));

const updateEntry = (itemId: string, change: (entry: ListEntry) => ListEntry) => {
  store.set(store.get().map((entry) => (entry.itemId === itemId ? change(entry) : entry)));
};

export const shoppingList = {
  add(itemId: string, name: string, quantity: number) {
    if (store.get().some((entry) => entry.itemId === itemId)) {
      updateEntry(itemId, (entry) => ({
        ...entry,
        quantity: clampQuantity(entry.quantity + quantity),
      }));
    } else {
      store.set([
        ...store.get(),
        { itemId, name, quantity: clampQuantity(quantity), maxPrice: null, receipts: [] },
      ]);
    }
  },
  setQuantity(itemId: string, quantity: number) {
    updateEntry(itemId, (entry) => ({ ...entry, quantity: clampQuantity(quantity) }));
  },
  setMaxPrice(itemId: string, maxPrice: number | null) {
    updateEntry(itemId, (entry) => ({ ...entry, maxPrice }));
  },
  buy(itemId: string, receipt: Receipt) {
    updateEntry(itemId, (entry) => ({ ...entry, receipts: [...entry.receipts, receipt] }));
  },
  cancelPurchase(itemId: string, receipt: Receipt) {
    updateEntry(itemId, (entry) => ({
      ...entry,
      receipts: entry.receipts.filter((candidate) => candidate !== receipt),
    }));
  },
  remove(itemId: string) {
    store.set(store.get().filter((entry) => entry.itemId !== itemId));
  },
  replace(entries: ListEntry[]) {
    store.set(entries);
  },
};
