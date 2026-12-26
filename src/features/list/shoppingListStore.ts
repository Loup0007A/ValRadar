import { useSyncExternalStore } from 'react';
import { z } from 'zod';
import type { ListEntry } from '@/domain/shoppingPlan';

const STORAGE_KEY = 'valradar:liste';
export const MAX_QUANTITY = 1_000_000;

const entriesSchema = z.array(
  z.object({
    itemId: z.string(),
    name: z.string(),
    quantity: z.number().int().min(1).max(MAX_QUANTITY),
  }),
);

function read(): ListEntry[] {
  try {
    return entriesSchema.parse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'));
  } catch {
    // Stockage bloqué ou contenu abîmé : on repart d'une liste vide.
    return [];
  }
}

let entries = read();
const listeners = new Set<() => void>();

function publish(next: ListEntry[]) {
  entries = next;
  listeners.forEach((listener) => {
    listener();
  });
}

function save(next: ListEntry[]) {
  publish(next);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // La liste reste utilisable jusqu'à la fermeture de la page.
  }
}

window.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY || event.key === null) publish(read());
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const clampQuantity = (quantity: number): number =>
  Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(quantity) || 1));

export const shoppingList = {
  add(itemId: string, name: string, quantity: number) {
    const existing = entries.find((entry) => entry.itemId === itemId);
    if (existing) {
      shoppingList.setQuantity(itemId, existing.quantity + quantity);
    } else {
      save([...entries, { itemId, name, quantity: clampQuantity(quantity) }]);
    }
  },
  setQuantity(itemId: string, quantity: number) {
    save(
      entries.map((entry) =>
        entry.itemId === itemId ? { ...entry, quantity: clampQuantity(quantity) } : entry,
      ),
    );
  },
  remove(itemId: string) {
    save(entries.filter((entry) => entry.itemId !== itemId));
  },
  clear() {
    save([]);
  },
};

export function useShoppingList(): readonly ListEntry[] {
  return useSyncExternalStore(subscribe, () => entries);
}
