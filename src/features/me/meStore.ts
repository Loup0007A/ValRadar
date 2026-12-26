import { z } from 'zod';
import { createPersistentStore } from '@/lib/persistentStore';

/** Pseudo choisi par le visiteur ; vide tant qu'il ne l'a pas donné. */
const [store, useStore] = createPersistentStore('valradar:pseudo', z.string(), '');

export const useMe = useStore;
export const setMe = store.set;
