import { z } from 'zod';
import { createPersistentStore } from '@/lib/persistentStore';

const [store, useStore] = createPersistentStore('valradar:record', z.number().int().min(0), 0);

export const useRecord = useStore;

export function submitScore(score: number) {
  if (score > store.get()) store.set(score);
}
