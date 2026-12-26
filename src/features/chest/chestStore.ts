import { z } from 'zod';
import { createPersistentStore } from '@/lib/persistentStore';

export const SLOT_COUNT = 27;

const slotSchema = z.object({ itemId: z.string(), price: z.number().positive() }).nullable();
export type Slot = z.infer<typeof slotSchema>;

const EMPTY: Slot[] = Array<Slot>(SLOT_COUNT).fill(null);

const [store, useStore] = createPersistentStore<Slot[]>(
  'valradar:coffre',
  z.array(slotSchema).length(SLOT_COUNT),
  EMPTY,
);

export const useChest: () => readonly Slot[] = useStore;

export const chest = {
  put(index: number, slot: Slot) {
    store.set(store.get().with(index, slot));
  },
  fill(slots: readonly Slot[]) {
    store.set(EMPTY.map((_, index) => slots[index] ?? null));
  },
};
