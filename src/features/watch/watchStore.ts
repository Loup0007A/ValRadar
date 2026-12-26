import { z } from 'zod';
import type { WatchEntry } from '@/domain/watch';
import { createPersistentStore } from '@/lib/persistentStore';

const [store, useStore] = createPersistentStore<WatchEntry[]>(
  'valradar:suivi',
  z.array(
    z.object({
      itemId: z.string(),
      name: z.string(),
      startPrice: z.number().nullable(),
      target: z.number().positive().nullable(),
    }),
  ),
  [],
);

export const useWatchlist: () => readonly WatchEntry[] = useStore;

export const watchlist = {
  follow(entry: WatchEntry) {
    store.set([...store.get().filter(({ itemId }) => itemId !== entry.itemId), entry]);
  },
  unfollow(itemId: string) {
    store.set(store.get().filter((entry) => entry.itemId !== itemId));
  },
};
